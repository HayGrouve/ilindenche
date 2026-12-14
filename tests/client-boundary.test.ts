import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  HOME_EVENTS_LIMIT,
  selectEventsForLiveSplit,
} from "@/components/editorial/event-schedule";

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

/** Value (non-type) names a file imports from `specifier`. */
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
  return names;
}

/**
 * On the server, every export of a "use client" module is a client
 * reference: a component renders fine, but a constant or helper is an opaque
 * stub (`HOME_EVENTS_LIMIT` became NaN and emptied the home events band).
 * So a module without "use client" may import only components (PascalCase)
 * and types from one.
 */
describe("server/client module boundary", () => {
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

describe("home events band selection", () => {
  it("hands the band the 3 newest past events plus everything ahead", () => {
    expect(HOME_EVENTS_LIMIT).toBe(3);
    const events = [
      "2026-12-20",
      "2026-12-10",
      "2026-11-30",
      "2026-11-20",
      "2026-11-10",
    ].map((date) => ({ slug: date, date }));
    expect(
      selectEventsForLiveSplit(events, "2026-12-14", HOME_EVENTS_LIMIT).map(
        (e) => e.slug
      )
    ).toEqual(["2026-12-20", "2026-12-10", "2026-11-30", "2026-11-20"]);
  });
});
