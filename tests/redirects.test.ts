import { describe, expect, it } from "vitest";
import {
  CANONICAL_PASSTHROUGH_LEGACY_URLS,
  DEFAULT_MEDIA_CDN_URL,
  getLegacyRedirects,
  TIER_1_PAGE_REDIRECT_MAP,
  TIER_2_DOWNLOAD_MAP,
  TIER_3_WILDCARD_REDIRECT_MAP,
} from "@/lib/redirects";

const ALL_13_LEGACY_EVENT_SOURCES = [
  "/sabitiya/oktomvri-mesec-na-tikvata-simvol-na-plodorodieto-i-svetlinata.html",
  "/sabitiya/chestvane-na-1-vi-noemvri-den-na-narodnite-buditelite-praznik-na-duhovnostta-znanieto-i-rodolyuyubieto-v-dg-52-ilindenche.html",
  "/sabitiya/01-06-2026g-parvi-yuni-den-na-deteto.html",
  "/sabitiya/24-05-2026g-denya-na-svetite-bratya-kiril-i-metodiy-praznik-na-balgarskata-azbuka-prosveta-i-kultura.html",
  "/sabitiya/den-na-otvorenite-vrati.html",
  "/sabitiya/zlatna-esen-v-nashata-gradina.html",
  "/sabitiya/o.html",
  "/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html",
  "/sabitiya/22-mart-den-na-vodata.html",
  "/sabitiya/s-grizha-za-po-malkite.html",
  "/sabitiya/decata-po-sveta.html",
  "/sabitiya/gosti-ot-chetvarta-grupa.html",
  "/sabitiya/pozdrav-kam-rayon-ilinden.html",
] as const;

const ALL_35_LEGACY_DOWNLOAD_IDS = [
  4, 5, 7, 8, 9, 10, 11, 17, 48, 57, 58, 67, 98, 151, 154, 155, 156, 157, 158,
  159, 160, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 178, 179, 180,
  181,
] as const;

describe("4-Tier 301 Legacy Redirects (ilindenche.net)", () => {
  const redirects = getLegacyRedirects({
    mediaCdnUrl: DEFAULT_MEDIA_CDN_URL,
    siteUrl: "https://ilindenche.net",
  });

  const bySource = new Map(redirects.map((rule) => [rule.source, rule]));

  it("marks every redirect rule as permanent HTTP 301", () => {
    expect(redirects.length).toBeGreaterThan(90);

    for (const rule of redirects) {
      const isPermanent =
        ("statusCode" in rule && rule.statusCode === 301) ||
        ("permanent" in rule && rule.permanent === true);
      expect(isPermanent, `Rule ${rule.source} must be permanent 301`).toBe(
        true
      );
    }
  });

  it("contains zero self-redirect loops and zero duplicate source patterns", () => {
    const seen = new Set<string>();

    for (const rule of redirects) {
      const key = `${rule.source}::${JSON.stringify(rule.has ?? [])}`;
      expect(seen.has(key), `Duplicate redirect source: ${key}`).toBe(false);
      seen.add(key);

      // Host-constrained rules (www -> apex) share path /:path* intentionally
      const hasHostCondition = rule.has?.some((h) => h.type === "host");
      if (!hasHostCondition) {
        expect(
          rule.source.replace(/\/$/, ""),
          `Self-redirect loop on ${rule.source}`
        ).not.toBe(rule.destination.replace(/\/$/, ""));
      }
    }
  });

  it("does not chain redirects (no destination matches another non-host redirect source)", () => {
    const nonHostSources = new Set(
      redirects
        .filter((rule) => !rule.has?.some((h) => h.type === "host"))
        .map((rule) => rule.source)
    );

    for (const rule of redirects) {
      if (rule.destination.startsWith("https://")) continue;
      expect(
        nonHostSources.has(rule.destination),
        `Redirect chain detected: ${rule.source} -> ${rule.destination}`
      ).toBe(false);
    }
  });

  it("covers all 69 crawled legacy URLs (exact redirects + canonical passthroughs)", () => {
    // 12 canonical passthroughs + 57 distinct crawled paths in Tier 1 (excluding the literal-space duplicate of sedmicno menu)
    const distinctTier1Crawled = TIER_1_PAGE_REDIRECT_MAP.filter(
      ([source]) => source !== "/za-roditelite/sedmicno menu.html"
    );
    expect(
      CANONICAL_PASSTHROUGH_LEGACY_URLS.length + distinctTier1Crawled.length
    ).toBe(69);
  });

  it("covers all critical broken URLs, typos, and consolidated stubs", () => {
    expect(bySource.get("/za-roditelite/sedmicno%20menu.html")?.destination).toBe(
      "/sedmichno-menyu"
    );
    expect(bySource.get("/za-roditelite/sedmicno menu.html")?.destination).toBe(
      "/sedmichno-menyu"
    );
    expect(bySource.get("/za-roditelite/sedmichno-menyu.html")?.destination).toBe(
      "/sedmichno-menyu"
    );
    expect(
      bySource.get("/za-roditelite/praznicen-calendar.html")?.destination
    ).toBe("/za-roditelite/praznichen-kalendar");
    expect(
      bySource.get("/za-roditelite/pochivni-dni-i-vakancii.html")?.destination
    ).toBe("/za-roditelite/praznichen-kalendar");
    expect(bySource.get("/za-nas/materialna-baza.html")?.destination).toBe(
      "/za-nas/koi-sme-nie"
    );
    expect(bySource.get("/za-nas/ekip.html")?.destination).toBe("/ekip");
    expect(bySource.get("/programa/sedmichna-programa.html")?.destination).toBe(
      "/za-roditelite/dneven-rezhim"
    );
    expect(
      bySource.get("/za-roditelite/dopalnitelni-deynosti.html")?.destination
    ).toBe("/dokumenti/dopalnitelni-obrazovatelni-deynosti");
    expect(
      bySource.get("/gallery/proekt-sofiya-sportuva.html")?.destination
    ).toBe("/proekti/sofiya-sportuva");
    expect(bySource.get("/proekti/proekt.html")?.destination).toBe(
      "/proekti/silen-start"
    );
  });

  it("covers all 13 legacy EventPost URLs with clean Latin slugs", () => {
    for (const source of ALL_13_LEGACY_EVENT_SOURCES) {
      const rule = bySource.get(source);
      expect(rule, `Missing legacy event redirect for ${source}`).toBeDefined();
      expect(rule?.destination).toMatch(/^\/sabitiya\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/);
    }
  });

  it("covers all 35 legacy /download-{id} endpoints (34 working + broken 151) pointing to R2 CDN", () => {
    expect(TIER_2_DOWNLOAD_MAP).toHaveLength(35);

    for (const id of ALL_35_LEGACY_DOWNLOAD_IDS) {
      const rule = bySource.get(`/download-${id}`);
      expect(rule, `Missing redirect for /download-${id}`).toBeDefined();
      expect(rule?.destination.startsWith(`${DEFAULT_MEDIA_CDN_URL}/`)).toBe(
        true
      );
    }

    // Broken /download-151/ maps to the working Agreement PDF
    expect(bySource.get("/download-151")?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf`
    );
  });

  it("covers both Cyrillic /uploads/*.pdf files (decoded + percent-encoded)", () => {
    const uploadRules = redirects.filter((rule) =>
      rule.source.startsWith("/uploads/")
    );
    expect(uploadRules).toHaveLength(4);

    for (const rule of uploadRules) {
      expect(rule.destination.startsWith(`${DEFAULT_MEDIA_CDN_URL}/documents/`)).toBe(
        true
      );
    }
  });

  it("respects custom NEXT_PUBLIC_S3_CDN_URL override without trailing slash issues", () => {
    const custom = getLegacyRedirects({
      mediaCdnUrl: "https://cdn.example.bg/",
    });
    const rule = custom.find((r) => r.source === "/download-180");
    expect(rule?.destination).toBe(
      "https://cdn.example.bg/menus/2026-12-07-detska-gradina.pdf"
    );
  });

  it("places Tier 3 wildcard catch-alls strictly AFTER all Tier 1 and Tier 2 exact matches", () => {
    const wildcardSources = new Set<string>(
      TIER_3_WILDCARD_REDIRECT_MAP.map(([source]) => source)
    );

    const firstWildcardIndex = redirects.findIndex((rule) =>
      wildcardSources.has(rule.source)
    );
    expect(firstWildcardIndex).toBeGreaterThan(0);

    // Every single exact /sabitiya/*.html, /gallery/*.html, and /download-{id} must precede wildcards
    const lastExactEventIndex = redirects.findLastIndex(
      (rule) =>
        rule.source.startsWith("/sabitiya/") && !wildcardSources.has(rule.source)
    );
    const lastExactGalleryIndex = redirects.findLastIndex(
      (rule) =>
        rule.source.startsWith("/gallery/") && !wildcardSources.has(rule.source)
    );
    const lastExactDownloadIndex = redirects.findLastIndex(
      (rule) =>
        /^\/download-\d+$/.test(rule.source) && !wildcardSources.has(rule.source)
    );

    expect(lastExactEventIndex).toBeLessThan(firstWildcardIndex);
    expect(lastExactGalleryIndex).toBeLessThan(firstWildcardIndex);
    expect(lastExactDownloadIndex).toBeLessThan(firstWildcardIndex);

    // Verify all 3 wildcard catch-alls exist with expected destinations
    expect(bySource.get("/sabitiya/:slug*.html")?.destination).toBe("/sabitiya");
    expect(bySource.get("/gallery/:slug*.html")?.destination).toBe("/galeriya");
    expect(bySource.get("/download-:id")?.destination).toBe("/dokumenti");
  });

  it("includes Tier 4 permanent 301 redirect from www.ilindenche.net to apex", () => {
    const wwwRule = redirects.find(
      (rule) =>
        rule.source === "/:path*" &&
        rule.has?.some((h) => h.type === "host" && h.value === "www.ilindenche.net")
    );
    expect(wwwRule).toBeDefined();
    expect(wwwRule?.destination).toBe("https://ilindenche.net/:path*");
    expect("statusCode" in (wwwRule ?? {}) && wwwRule?.statusCode).toBe(301);
  });
});
