import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import { DEFAULT_OG_IMAGE, OG_LOCALE, SITE_NAME, SITE_URL } from "@/lib/seo";

/**
 * Every URL in the sitemap must share with a canonical `og:url`. Next
 * replaces (does not merge) the layout's `openGraph`, so a page that forgets
 * it loses the url; a page that sets it must also repeat siteName/locale and
 * keep an image.
 */

interface PageModule {
  metadata?: Metadata;
  generateMetadata?: (props: {
    params: Promise<Record<string, string>>;
  }) => Metadata | Promise<Metadata>;
}

// Vite's `import.meta.glob` (typed in `vite/client`, not loaded here).
const pageModules = (
  import.meta as ImportMeta & {
    glob: (pattern: string) => Record<string, () => Promise<unknown>>;
  }
).glob("../src/app/**/page.tsx") as Record<string, () => Promise<PageModule>>;

interface Route {
  segments: string[];
  load: () => Promise<PageModule>;
}

/** `../src/app/(legal)/x/[slug]/page.tsx` -> `["x", "[slug]"]`. */
const ROUTES: Route[] = Object.entries(pageModules).map(([file, load]) => ({
  segments: file
    .replace(/^\.\.\/src\/app\/?/, "")
    .replace(/\/?page\.tsx$/, "")
    .split("/")
    .filter((segment) => segment && !/^\(.*\)$/.test(segment)),
  load,
}));

function matchRoute(
  pathname: string
): { route: Route; params: Record<string, string> } | undefined {
  const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const candidates = ROUTES.filter((route) => route.segments.length === parts.length)
    // Static segments win over dynamic ones.
    .sort(
      (a, b) =>
        a.segments.filter((s) => s.startsWith("[")).length -
        b.segments.filter((s) => s.startsWith("[")).length
    );
  for (const route of candidates) {
    const params: Record<string, string> = {};
    const ok = route.segments.every((segment, index) => {
      const dynamic = segment.match(/^\[(.+)\]$/);
      if (dynamic) {
        params[dynamic[1]] = parts[index];
        return true;
      }
      return segment === parts[index];
    });
    if (ok) return { route, params };
  }
  return undefined;
}

async function resolveMetadata(
  route: Route,
  params: Record<string, string>
): Promise<Metadata> {
  const mod = await route.load();
  if (mod.generateMetadata) {
    return mod.generateMetadata({ params: Promise.resolve(params) });
  }
  return mod.metadata ?? {};
}

describe("page metadata for every sitemap URL", () => {
  const entries = buildSitemapEntries(new Map());

  it("finds a page module for every sitemap URL", () => {
    expect(ROUTES.length).toBeGreaterThan(10);
    for (const entry of entries) {
      const pathname = entry.url.slice(SITE_URL.length) || "/";
      expect(matchRoute(pathname), entry.url).toBeDefined();
    }
  });

  it(
    "sets a canonical og:url plus siteName, locale and an image",
    async () => {
      for (const entry of entries) {
        const pathname = entry.url.slice(SITE_URL.length) || "/";
        const match = matchRoute(pathname);
        if (!match) continue;
        const metadata = await resolveMetadata(match.route, match.params);
        const og = metadata.openGraph;
        expect(og, entry.url).toBeDefined();
        expect(og?.url, entry.url).toBe(entry.url);
        expect(og?.siteName, entry.url).toBe(SITE_NAME);
        expect(og?.locale, entry.url).toBe(OG_LOCALE);
        const images = og?.images;
        expect(
          Array.isArray(images) ? images.length : images ? 1 : 0,
          entry.url
        ).toBeGreaterThan(0);
      }
    },
    60_000
  );
});

describe("site-wide share image", () => {
  it("is a small static JPEG", () => {
    const file = path.join(process.cwd(), "public", DEFAULT_OG_IMAGE.url);
    const bytes = fs.readFileSync(file);
    expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    expect(bytes.length).toBeLessThan(300 * 1024);
  });
});
