import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ABOUT_DROPDOWN,
  FOOTER_COLUMNS,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
} from "@/components/layout/nav-data";
import { getAllGroups } from "@/lib/content";
import {
  readGroupSlugs,
  redirectMissingGroupsToTeam,
} from "@/lib/group-redirects";
import {
  getLegacyRedirects,
  TIER_1_PAGE_REDIRECT_MAP,
  TIER_2_DOWNLOAD_MAP,
} from "@/lib/redirects";

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "src", "app");

/**
 * Resolves a concrete Next.js App Router pathname (e.g. `/obshti-usloviya`,
 * `/dokumenti/blanki`, `/sabitiya/2026-10-21-mesec-na-tikvata`) against
 * `src/app/**\/page.tsx`, supporting route groups like `(legal)` and dynamic
 * segments like `[slug]` / `[category]`.
 */
function hasMatchingAppRoute(routePath: string): boolean {
  const normalized = routePath.split("?")[0].split("#")[0].replace(/\/+$/, "");
  const segments = normalized.split("/").filter(Boolean);

  function matchFrom(dir: string, segIndex: number): boolean {
    if (!fs.existsSync(dir)) return false;

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    if (segIndex === segments.length) {
      if (entries.some((e) => e.isFile() && e.name === "page.tsx")) {
        return true;
      }
      // Route groups like (legal) can also contain page.tsx at the same URL depth
      return entries.some(
        (e) =>
          e.isDirectory() &&
          /^\(.+\)$/.test(e.name) &&
          matchFrom(path.join(dir, e.name), segIndex)
      );
    }

    const segment = segments[segIndex];

    // 1. Exact folder match
    if (
      entries.some((e) => e.isDirectory() && e.name === segment) &&
      matchFrom(path.join(dir, segment), segIndex + 1)
    ) {
      return true;
    }

    // 2. Transparent route groups `(groupName)`
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        /^\(.+\)$/.test(entry.name) &&
        matchFrom(path.join(dir, entry.name), segIndex)
      ) {
        return true;
      }
    }

    // 3. Dynamic segment `[param]`
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        /^\[[^.\]]+\]$/.test(entry.name) &&
        matchFrom(path.join(dir, entry.name), segIndex + 1)
      ) {
        return true;
      }
    }

    return false;
  }

  return matchFrom(APP_DIR, 0);
}

describe("Routes, redirects and bundled files", () => {
  it("verifies every route referenced in TIER_1_PAGE_REDIRECT_MAP and nav-data.ts has a real src/app/**/page.tsx file", () => {
    const navRoutes = [
      ...ABOUT_DROPDOWN.items.map((i) => i.href),
      ...PARENTS_DROPDOWN.items.map((i) => i.href),
      ...PRIMARY_DIRECT_LINKS.map((i) => i.href),
      ...FOOTER_COLUMNS.flatMap((col) => col.links.map((l) => l.href)),
    ];

    const redirectDestinations = TIER_1_PAGE_REDIRECT_MAP.map(
      ([, dest]) => dest
    );

    const allInternalRoutes = [
      ...new Set([...navRoutes, ...redirectDestinations]),
    ].filter((href) => href.startsWith("/"));

    for (const route of allInternalRoutes) {
      expect(
        hasMatchingAppRoute(route),
        `No matching src/app/**/page.tsx found for route "${route}"`
      ).toBe(true);
    }
  });

  it("sends every old group address to a page that exists, whichever groups remain", () => {
    const existing = new Set(getAllGroups().map((group) => `/ekip/${group.slug}`));
    const destinations = redirectMissingGroupsToTeam(
      getLegacyRedirects(),
      readGroupSlugs()
    )
      .filter((redirect) => redirect.source.startsWith("/ekip/grupa-"))
      .map((redirect) => redirect.destination);

    expect(destinations.length).toBeGreaterThan(0);
    for (const destination of destinations) {
      expect(destination === "/ekip" || existing.has(destination), destination).toBe(
        true
      );
    }
  });

  it("includes optimized real building photos (< 150 KB each)", () => {
    for (const filename of ["sgrada-1.jpg", "sgrada-2.jpg"]) {
      const filePath = path.join(ROOT, "public", "images", filename);
      expect(fs.existsSync(filePath), `Missing ${filePath}`).toBe(true);
      const bytes = fs.statSync(filePath).size;
      expect(bytes).toBeGreaterThan(5_000);
      expect(bytes).toBeLessThan(150 * 1024);
    }
  });

  it("records every working legacy download (34 /download-* + 2 /uploads PDFs + 2 Google Drive PDFs) in scripts/media-manifest.json", () => {
    const manifestPath = path.join(ROOT, "scripts", "media-manifest.json");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      assets: {
        kind: string;
        r2Key: string;
        sourceUrl: string;
        legacyDownloadId?: number;
      }[];
    };

    const r2KeySet = new Set(manifest.assets.map((a) => `/${a.r2Key}`));

    // Copies of event photos: the upload script must not store them again.
    expect(
      manifest.assets.filter((a) => a.r2Key.startsWith("albums/"))
    ).toEqual([]);

    // Every working TIER_2_DOWNLOAD_MAP target must appear in the manifest
    for (const [downloadId, r2Path] of TIER_2_DOWNLOAD_MAP) {
      expect(
        r2KeySet.has(r2Path),
        `Missing manifest entry for download-${downloadId} -> ${r2Path}`
      ).toBe(true);
    }

    // Both re-hosted Google Drive admissions PDFs must appear in the manifest
    expect(r2KeySet.has("/documents/neobhodimi-dokumenti-priem-yasla.pdf")).toBe(
      true
    );
    expect(
      r2KeySet.has("/documents/neobhodimi-dokumenti-priem-parva-grupa.pdf")
    ).toBe(true);
  });
});
