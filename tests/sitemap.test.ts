import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { latestDate, parseGitLogDates } from "@/lib/git-dates";
import { STATIC_ROUTES, buildSitemapEntries } from "@/lib/sitemap-entries";

const LOG = [
  "__commit__ aaa 2026-12-10T00:30:19+02:00",
  "",
  "content/pages/priem.mdx",
  "content/events/a.mdx",
  "__commit__ bbb 2026-11-01T10:00:00+02:00",
  "",
  "content/pages/priem.mdx",
  "content/pages/istoriya.mdx",
  "__commit__ ccc 2026-01-01T10:00:00+02:00",
  "",
  "content/pages/koi-sme-nie.mdx",
  "content/pages/istoriya.mdx",
].join("\n");

describe("parseGitLogDates", () => {
  it("keeps the newest commit date per file", () => {
    const dates = parseGitLogDates(LOG);
    expect(dates.get("content/pages/priem.mdx")).toBe("2026-12-10T00:30:19+02:00");
    expect(dates.get("content/pages/istoriya.mdx")).toBe("2026-11-01T10:00:00+02:00");
    expect(dates.get("content/pages/koi-sme-nie.mdx")).toBe("2026-01-01T10:00:00+02:00");
  });

  it("gives no date to files whose newest commit is a shallow-clone boundary", () => {
    const dates = parseGitLogDates(LOG, new Set(["ccc"]));
    expect(dates.has("content/pages/koi-sme-nie.mdx")).toBe(false);
    expect(dates.get("content/pages/istoriya.mdx")).toBe("2026-11-01T10:00:00+02:00");
  });

  it("returns an empty map without git output", () => {
    expect(parseGitLogDates("").size).toBe(0);
  });
});

describe("latestDate", () => {
  it("matches files and folders", () => {
    const dates = parseGitLogDates(LOG);
    expect(latestDate(dates, ["content/pages"])?.toISOString()).toBe(
      "2026-12-09T22:30:19.000Z"
    );
    expect(latestDate(dates, ["content/pages/koi-sme-nie.mdx"])?.toISOString()).toBe(
      "2026-01-01T08:00:00.000Z"
    );
    expect(latestDate(dates, ["content/pag"])).toBeUndefined();
  });
});

describe("buildSitemapEntries", () => {
  it("never uses the build time as lastModified", () => {
    const before = Date.now();
    const entries = buildSitemapEntries(new Map());
    for (const entry of entries) {
      if (entry.lastModified) {
        expect(new Date(entry.lastModified).getTime()).toBeLessThan(before - 60_000);
      }
    }
  });

  it("omits lastModified when neither git nor the content has a date", () => {
    const entries = buildSitemapEntries(new Map());
    const contacts = entries.find((entry) => entry.url.endsWith("/kontakti"));
    expect(contacts).toBeDefined();
    expect(contacts?.lastModified).toBeUndefined();
  });

  it("prefers the git date of the content file", () => {
    const entries = buildSitemapEntries(
      new Map([["content/settings/site.json", "2026-12-01T12:00:00+02:00"]])
    );
    const contacts = entries.find((entry) => entry.url.endsWith("/kontakti"));
    expect(contacts?.lastModified).toEqual(new Date("2026-12-01T12:00:00+02:00"));
  });

  it("has unique URLs and includes the new parent pages", () => {
    const urls = buildSitemapEntries(new Map()).map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("https://ilindenche.net/za-roditelite/otsastviya");
    expect(urls).toContain("https://ilindenche.net/za-roditelite/dopalnitelni-deynosti");
  });
});

/** Static routes in `src/app` (no dynamic segments; route groups dropped). */
function listStaticRoutes(dir: string, segments: string[] = []): { route: string; file: string }[] {
  const found: { route: string; file: string }[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      if (entry.name === "page.tsx") {
        found.push({ route: `/${segments.join("/")}`, file: path.join(dir, entry.name) });
      }
      continue;
    }
    const name = entry.name;
    if (name.startsWith("[") || name.startsWith("_") || name.startsWith("@")) continue;
    const next = name.startsWith("(") ? segments : [...segments, name];
    found.push(...listStaticRoutes(path.join(dir, name), next));
  }
  return found;
}

describe("sitemap coverage", () => {
  const sitemapPaths = new Set(STATIC_ROUTES.map((route) => route.path || "/"));

  it("lists every static page route in src/app (except aliases with another canonical)", () => {
    const missing = listStaticRoutes(path.join(process.cwd(), "src/app"))
      .filter(({ route, file }) => {
        const canonical = fs
          .readFileSync(file, "utf8")
          .match(/canonical:\s*["'`]([^"'`]+)["'`]/)?.[1];
        return !canonical || canonical === route;
      })
      .map(({ route }) => route)
      .filter((route) => !sitemapPaths.has(route));
    expect(missing).toEqual([]);
  });

  it("uses every content/pages file somewhere in the sitemap", () => {
    const slugs = fs
      .readdirSync(path.join(process.cwd(), "content/pages"))
      .map((file) => file.replace(/\.(mdx|md)$/, ""));
    const usedByRoutes = new Set(STATIC_ROUTES.map((route) => route.page));
    const urls = buildSitemapEntries(new Map()).map((entry) => entry.url);
    const missing = slugs.filter(
      (slug) => !usedByRoutes.has(slug) && !urls.some((url) => url.endsWith(`/${slug}`))
    );
    expect(missing).toEqual([]);
  });
});
