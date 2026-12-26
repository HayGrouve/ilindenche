import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(__dirname, "../src");

function listSourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

function isClientModule(source: string): boolean {
  return /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*["']use client["']/.test(
    source
  );
}

function resolveImport(fromFile: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = path.join(SRC_ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

/**
 * Value (non-type) bindings an import or re-export clause creates: named
 * imports, the default import, a namespace import (`* as ns`, reported as
 * `* as ns`), and everything (`export * from`, reported as `*`).
 */
function importedValueNames(clause: string): string[] {
  const names: string[] = [];
  const braces = /\{([^}]*)\}/.exec(clause);
  if (braces) {
    for (const raw of braces[1].split(",")) {
      const item = raw.trim();
      if (!item || item.startsWith("type ")) continue;
      names.push(item.split(/\s+as\s+/)[0].trim());
    }
  }
  const outside = clause.replace(/\{[^}]*\}/, "").trim();
  if (outside === "*") names.push("*");
  const namespace = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(outside);
  if (namespace) names.push(`* as ${namespace[1]}`);
  const defaultName = /^([A-Za-z_$][\w$]*)\s*(?:,|$)/.exec(outside);
  if (defaultName) names.push(defaultName[1]);
  return names;
}

/** Modules whose values a file imports or re-exports; type-only ones are left out. */
function valueImportSpecifiers(source: string): string[] {
  const re =
    /^(?:import|export)\s+(?!type\s)(?:([^;"']*?)\s+from\s+)?["']([^"']+)["']/gm;
  return [...source.matchAll(re)]
    .filter(([, clause]) => !clause || importedValueNames(clause).length > 0)
    .map(([, , specifier]) => specifier);
}

/** The shortest chain of value imports from a file to zod, or null. */
function importChainToZod(entry: string): string[] | null {
  const queue = [[entry]];
  const seen = new Set([entry]);
  for (const chain of queue) {
    const file = chain[chain.length - 1];
    for (const specifier of valueImportSpecifiers(
      fs.readFileSync(file, "utf8")
    )) {
      if (/^zod(?:\/|$)/.test(specifier)) return [...chain, specifier];
      const target = resolveImport(file, specifier);
      if (!target || seen.has(target)) continue;
      seen.add(target);
      queue.push([...chain, target]);
    }
  }
  return null;
}

/**
 * On the server, every export of a "use client" module is a client
 * reference: a component renders fine, but a constant or helper is an opaque
 * stub (`HOME_EVENTS_LIMIT` became NaN and emptied the home events band).
 * So a module without "use client" may import only components (PascalCase)
 * and types from one.
 */
describe("server/client module boundary", () => {
  it("reads named, default and namespace imports", () => {
    expect(importedValueNames("{ Foo, type Bar, baz as qux }")).toEqual([
      "Foo",
      "baz",
    ]);
    expect(importedValueNames("Header")).toEqual(["Header"]);
    expect(importedValueNames("helpers")).toEqual(["helpers"]);
    expect(importedValueNames("* as menu")).toEqual(["* as menu"]);
    expect(importedValueNames("View, { LIMIT }")).toEqual(["LIMIT", "View"]);
  });

  it("imports only components and types from \"use client\" modules", () => {
    const files = listSourceFiles(SRC_ROOT);
    const violations: string[] = [];

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      if (isClientModule(source)) continue;

      const importRe = /^import\s+(?!type\s)([\s\S]*?)\s+from\s+["']([^"']+)["']/gm;
      for (const match of source.matchAll(importRe)) {
        const target = resolveImport(file, match[2]);
        if (!target || !isClientModule(fs.readFileSync(target, "utf8"))) {
          continue;
        }
        for (const name of importedValueNames(match[1])) {
          // A namespace object is never a component reference.
          if (!/^[A-Z][a-z]/.test(name)) {
            violations.push(
              `${path.relative(SRC_ROOT, file)} imports ${name} from ${match[2]}`
            );
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});

/**
 * Schemas are only needed at build time. One constant imported as a value
 * from `@/lib/types` once put all of zod (27 kB gzipped) on the home, menu
 * and documents pages; constants for client code live in `@/lib/domain`.
 */
describe("zod stays out of the browser bundle", () => {
  it("reads value imports and re-exports, not type-only ones", () => {
    const source = `
import "./side-effect";
import Header, { type HeaderProps } from "./default";
import {
  LIMIT,
  type Foo,
} from "./mixed";
import { type A, type B } from "./inline-types";
import type { C } from "./types";
export { cn } from "./named"
export * from "./all";
export * as ns from "./namespace";
export type { D } from "./export-types";
export { type E } from "./export-inline-types";
export const from = "./constant";
`;
    expect(valueImportSpecifiers(source)).toEqual([
      "./side-effect",
      "./default",
      "./mixed",
      "./named",
      "./all",
      "./namespace",
    ]);
  });

  it("finds zod in the schemas module", () => {
    expect(importChainToZod(path.join(SRC_ROOT, "lib/types.ts"))).toContain(
      "zod/v4"
    );
  });

  it("is not reached by value imports from any \"use client\" module", () => {
    const clientFiles = listSourceFiles(SRC_ROOT).filter((file) =>
      isClientModule(fs.readFileSync(file, "utf8"))
    );
    expect(clientFiles.length).toBeGreaterThan(0);

    const chains = clientFiles.flatMap((file) => {
      const chain = importChainToZod(file);
      if (!chain) return [];
      return chain
        .map((step) =>
          path.isAbsolute(step) ? path.relative(SRC_ROOT, step) : step
        )
        .join(" -> ");
    });

    expect(chains).toEqual([]);
  });
});
