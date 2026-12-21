import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import {
  readGroupSlugs,
  redirectMissingGroupsToTeam,
} from "@/lib/group-redirects";
import {
  CANONICAL_PASSTHROUGH_LEGACY_URLS,
  CURRENT_MENU_DOWNLOAD_IDS,
  DEFAULT_MEDIA_CDN_URL,
  EDITOR_SHORTCUT_PATHS,
  getEditorShortcutRedirects,
  getLegacyRedirects,
  POST_AUDIT_PAGE_REDIRECT_MAP,
  resolveLegacyQueryStripRedirect,
  TIER_1_PAGE_REDIRECT_MAP,
  TIER_2_DOWNLOAD_MAP,
  TIER_3_WILDCARD_REDIRECT_MAP,
  UPLOADS_AGREEMENT_FILENAME,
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

const ALL_38_LEGACY_DOWNLOAD_IDS = [
  4, 5, 7, 8, 9, 10, 11, 17, 48, 57, 58, 67, 98, 151, 154, 155, 156, 157, 158,
  159, 160, 162, 163, 164, 165, 166, 167, 169, 170, 171, 178, 179, 180,
  181, 185, 186, 187, 188,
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
      const key = `${rule.source}::${JSON.stringify(rule.has ?? [])}::${JSON.stringify(rule.missing ?? [])}`;
      expect(seen.has(key), `Duplicate redirect source: ${key}`).toBe(false);
      seen.add(key);

      // Host-constrained rules (www -> apex) share path /:path* intentionally.
      // With `skipTrailingSlashRedirect: true` Next.js uses strict trailing-slash
      // matching, so `/ekip/` -> `/ekip` is a 1-hop 301 and not a self-loop.
      const hasHostCondition = rule.has?.some((h) => h.type === "host");
      if (!hasHostCondition) {
        expect(rule.source, `Self-redirect loop on ${rule.source}`).not.toBe(
          rule.destination
        );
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
      if (rule.source === "/:path+/") continue;
      expect(
        nonHostSources.has(rule.destination),
        `Redirect chain detected: ${rule.source} -> ${rule.destination}`
      ).toBe(false);
    }
  });

  it("covers all 69 crawled legacy URLs (exact redirects + canonical passthroughs)", () => {
    // 12 canonical passthroughs + 57 distinct crawled paths in Tier 1 (excluding the literal-space duplicate of sedmicno menu)
    // The merged album URL (#38) is a new-site path, not a crawled legacy URL.
    const distinctTier1Crawled = TIER_1_PAGE_REDIRECT_MAP.filter(
      ([source]) =>
        source !== "/za-roditelite/sedmicno menu.html" &&
        source !== "/galeriya/decata-ot-chetvarta-grupa-zdravec"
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
    ).toBe("/za-roditelite/dopalnitelni-deynosti");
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

  it("covers all 38 legacy /download-{id} and /download-{id}/ endpoints (direct 1-hop 301 to R2 CDN)", () => {
    expect(TIER_2_DOWNLOAD_MAP).toHaveLength(38);

    for (const id of ALL_38_LEGACY_DOWNLOAD_IDS) {
      const rule = bySource.get(`/download-${id}`);
      const trailingSlashRule = bySource.get(`/download-${id}/`);
      expect(rule, `Missing redirect for /download-${id}`).toBeDefined();
      expect(
        trailingSlashRule,
        `Missing direct trailing-slash redirect for /download-${id}/`
      ).toBeDefined();
      expect(rule?.destination.startsWith(`${DEFAULT_MEDIA_CDN_URL}/`)).toBe(
        true
      );
      expect(trailingSlashRule?.destination).toBe(rule?.destination);
    }

    // Direct trailing-slash /download-180/ -> R2 menu PDF in 1 hop
    expect(bySource.get("/download-180/")?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/menus/2026-12-07-detska-gradina.pdf`
    );

    // Broken /download-151/ maps to the working Agreement PDF
    expect(bySource.get("/download-151")?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf`
    );
    expect(bySource.get("/download-151/")?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf`
    );
  });

  it("covers legacy trailing-slash routes directly with 1-hop 301 and strips ?cf= on /kontakti", () => {
    expect(bySource.get("/za-nas/")?.destination).toBe("/za-nas/koi-sme-nie");
    expect(bySource.get("/dokumenti/")?.destination).toBe("/dokumenti");
    expect(bySource.get("/proekti/")?.destination).toBe("/proekti");
    expect(bySource.get("/programa/")?.destination).toBe(
      "/za-roditelite/dneven-rezhim"
    );
    expect(bySource.get("/za-roditelite/")?.destination).toBe(
      "/za-roditelite/priem"
    );
    expect(bySource.get("/sabitiya/")?.destination).toBe("/sabitiya");
    expect(bySource.get("/gallery/")?.destination).toBe("/galeriya");
    expect(bySource.get("/ekip/")?.destination).toBe("/ekip");
    expect(bySource.get("/kontakti/")?.destination).toBe("/kontakti");
    expect(bySource.get("/obshti-usloviya/")?.destination).toBe(
      "/obshti-usloviya"
    );
    expect(bySource.get("/politika-za-lichni-danni/")?.destination).toBe(
      "/politika-za-lichni-danni"
    );

    // /kontakti/?cf=1 and /kontakti?cf=1 strip ?cf= in a direct 1-hop 301
    expect(
      resolveLegacyQueryStripRedirect("/kontakti/", new URLSearchParams("cf=1"))
    ).toEqual({ destination: "/kontakti", statusCode: 301 });
    expect(
      resolveLegacyQueryStripRedirect("/kontakti", new URLSearchParams("cf=2"))
    ).toEqual({ destination: "/kontakti", statusCode: 301 });
    expect(
      resolveLegacyQueryStripRedirect("/kontakti", new URLSearchParams(""))
    ).toBeNull();
  });

  it("covers both Cyrillic /uploads/*.pdf files (decoded, RFC 3986 literal parens, and %28/%29)", () => {
    const uploadRules = redirects.filter(
      (rule) =>
        rule.source.startsWith("/uploads/") && rule.source.endsWith(".pdf")
    );
    expect(uploadRules.length).toBeGreaterThanOrEqual(6);

    for (const rule of uploadRules) {
      expect(rule.destination.startsWith(`${DEFAULT_MEDIA_CDN_URL}/documents/`)).toBe(
        true
      );
    }

    // RFC 3986 browser/Googlebot form: percent-encoded Cyrillic + literal ( and ) escaped for path-to-regexp
    const rfc3986LiteralParensSource = `/uploads/${encodeURI(
      UPLOADS_AGREEMENT_FILENAME
    ).replace(/[()]/g, "\\$&")}`;
    const encodeUriComponentLiteralParensSource = `/uploads/${encodeURIComponent(
      UPLOADS_AGREEMENT_FILENAME
    ).replace(/[()]/g, "\\$&")}`;

    expect(bySource.get(rfc3986LiteralParensSource)?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf`
    );
    expect(bySource.get(encodeUriComponentLiteralParensSource)?.destination).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf`
    );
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
        /^\/download-\d+\/?$/.test(rule.source) &&
        !wildcardSources.has(rule.source)
    );

    expect(lastExactEventIndex).toBeLessThan(firstWildcardIndex);
    expect(lastExactGalleryIndex).toBeLessThan(firstWildcardIndex);
    expect(lastExactDownloadIndex).toBeLessThan(firstWildcardIndex);

    // Verify all wildcard catch-alls exist with expected destinations
    expect(bySource.get("/sabitiya/:slug*.html")?.destination).toBe("/sabitiya");
    expect(bySource.get("/gallery/:slug*.html")?.destination).toBe("/galeriya");
    expect(bySource.get("/download-:id")?.destination).toBe("/dokumenti");
    expect(bySource.get("/download-:id/")?.destination).toBe("/dokumenti");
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

/**
 * Resolves a request path the way Next.js does for `redirects()` with
 * `skipTrailingSlashRedirect: true`: first matching rule wins, strict
 * trailing-slash matching, host-constrained rules skipped (apex requests).
 */
function resolveRedirect(
  rules: ReturnType<typeof getLegacyRedirects>,
  pathname: string
): string | null {
  for (const rule of rules) {
    if (rule.has?.some((h) => h.type === "host")) continue;
    const match = getPathMatch(rule.source, {
      strict: true,
      removeUnnamedParams: true,
    })(pathname);
    if (match) return rule.destination;
  }
  return null;
}

describe("Old-site pages added after the audit (#33)", () => {
  const redirects = getLegacyRedirects({
    mediaCdnUrl: DEFAULT_MEDIA_CDN_URL,
    siteUrl: "https://ilindenche.net",
  });

  const cases: ReadonlyArray<readonly [source: string, destination: string]> = [
    ["/priem", "/za-roditelite/priem"],
    ["/priem/", "/za-roditelite/priem"],
    ["/priem/svobodni-mesta.html", "/za-roditelite/priem#svobodni-mesta"],
    ["/priem/nova-stranitsa.html", "/za-roditelite/priem"],
    ["/priem/nyakakva/papka/", "/za-roditelite/priem"],
    ["/dod", "/za-roditelite/dopalnitelni-deynosti"],
    ["/dod/", "/za-roditelite/dopalnitelni-deynosti"],
    ["/dod/obyava.html", "/za-roditelite/dopalnitelni-deynosti"],
    ["/dod/arhiv/", "/za-roditelite/dopalnitelni-deynosti"],
    ["/download-182/", "/sedmichno-menyu"],
    ["/download-183/", "/sedmichno-menyu"],
    ["/download-184/", "/sedmichno-menyu"],
    ["/download-182", "/sedmichno-menyu"],
    ["/download-184", "/sedmichno-menyu"],
    ["/za-nas/profil-na-kupuvacha", "/dokumenti/profil-na-kupuvacha"],
    ["/za-nas/karta-na-sayta", "/karta-na-sayta"],
    [
      "/uploads/dentity.eop.bg/Account/Login",
      "/dokumenti/profil-na-kupuvacha",
    ],
  ];

  it.each(cases)("redirects %s to %s in one hop", (source, destination) => {
    const landed = resolveRedirect(redirects, source);
    expect(landed).toBe(destination);

    // One hop: the landing path itself must not match any redirect rule.
    const landingPath = destination.split("#")[0];
    expect(
      resolveRedirect(redirects, landingPath),
      `${destination} would redirect again`
    ).toBeNull();
  });

  it("sends every current Weekly Menu download to the live menu, ahead of the /download-:id catch-all", () => {
    expect(CURRENT_MENU_DOWNLOAD_IDS).toEqual([182, 183, 184, 189, 190]);
    for (const id of CURRENT_MENU_DOWNLOAD_IDS) {
      expect(TIER_2_DOWNLOAD_MAP.some(([mapped]) => mapped === id)).toBe(false);
    }

    // Unknown downloads still fall through to the Document library.
    expect(resolveRedirect(redirects, "/download-999/")).toBe("/dokumenti");
    // Archived R2 copies are unchanged.
    expect(resolveRedirect(redirects, "/download-180/")).toBe(
      `${DEFAULT_MEDIA_CDN_URL}/menus/2026-12-07-detska-gradina.pdf`
    );
  });

  it.each([
    ["/za-nas/karta-na-sayta/", "/karta-na-sayta"],
    ["/za-nas/profil-na-kupuvacha/", "/dokumenti/profil-na-kupuvacha"],
    [
      "/galeriya/decata-ot-chetvarta-grupa-zdravec/",
      "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme#snimki",
    ],
  ])("redirects the trailing-slash form %s to %s in one hop", (source, destination) => {
    expect(resolveRedirect(redirects, source)).toBe(destination);
    expect(resolveRedirect(redirects, destination.split("#")[0])).toBeNull();
  });

  it("lands every exact source and its trailing-slash form in one hop", () => {
    const exact = [...TIER_1_PAGE_REDIRECT_MAP, ...POST_AUDIT_PAGE_REDIRECT_MAP].filter(
      ([source]) => !/[:*()?+]/.test(source)
    );
    expect(exact.length).toBeGreaterThan(40);
    for (const [source, destination] of exact) {
      const forms = source.endsWith("/") ? [source] : [source, `${source}/`];
      for (const form of forms) {
        expect(resolveRedirect(redirects, form), form).toBe(destination);
      }
      if (!destination.startsWith("http")) {
        expect(
          resolveRedirect(redirects, destination.split("#")[0]),
          `${destination} would redirect again`
        ).toBeNull();
      }
    }
  });

  it("keeps the generic trailing-slash fallback for other paths", () => {
    expect(resolveRedirect(redirects, "/sedmichno-menyu/")).toBe("/:path+");
    expect(resolveRedirect(redirects, "/za-roditelite/priem")).toBeNull();
  });
});

describe("redirectMissingGroupsToTeam", () => {
  const oldAddresses = (redirects: { source: string; destination: string }[]) =>
    redirects.filter((r) => r.source.startsWith("/ekip/grupa-"));

  it("sends the old address of a deleted group to /ekip", () => {
    const redirects = redirectMissingGroupsToTeam(
      getLegacyRedirects(),
      new Set(["grupa-delfin"])
    );
    const bySource = new Map(
      oldAddresses(redirects).map((r) => [r.source, r.destination])
    );
    expect(bySource.get("/ekip/grupa-delfin.html")).toBe("/ekip/grupa-delfin");
    expect(bySource.get("/ekip/grupa-cvete.html")).toBe("/ekip");
    expect(redirects).toHaveLength(getLegacyRedirects().length);
  });

  it("changes nothing when the groups cannot be read", () => {
    expect(readGroupSlugs("/no/such/folder")).toBeUndefined();
    // Every Група deleted: git drops the empty folder.
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "groups-"));
    fs.mkdirSync(path.join(root, "content"));
    expect(readGroupSlugs(root)).toEqual(new Set());
    fs.rmSync(root, { recursive: true });
    expect(
      redirectMissingGroupsToTeam(getLegacyRedirects(), undefined)
    ).toEqual(getLegacyRedirects());
  });
});

describe("short editor address (/redaktor)", () => {
  // Same order as next.config.ts: legacy rules first, then the shortcuts.
  const rules = [...getLegacyRedirects(), ...getEditorShortcutRedirects()];

  it("sends /redaktor to the editor with a temporary redirect", () => {
    expect(getEditorShortcutRedirects()).toEqual([
      { source: "/redaktor", destination: "/admin", permanent: false },
    ]);
    expect(resolveRedirect(rules, "/redaktor")).toBe("/admin");
  });

  it("is not taken by a legacy rule, and /redaktor/ reaches it without the slash", () => {
    for (const path of EDITOR_SHORTCUT_PATHS) {
      expect(resolveRedirect(getLegacyRedirects(), path)).toBeNull();
      // The legacy trailing-slash rule (`/:path+/` -> `/:path+`) drops it.
      expect(resolveRedirect(rules, `${path}/`)).toBe("/:path+");
    }
  });
});
