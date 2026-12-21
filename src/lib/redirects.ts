import type { Redirect } from "next/dist/lib/load-custom-routes";

export const DEFAULT_SITE_URL = "https://ilindenche.net";
export const DEFAULT_MEDIA_CDN_URL = "https://media.ilindenche.net";

export interface RedirectOptions {
  /** Base CDN URL for migrated PDFs/documents on Cloudflare R2. */
  mediaCdnUrl?: string;
  /** Canonical apex origin (no trailing slash). */
  siteUrl?: string;
}

/**
 * Legacy routes that map to the exact same canonical path once the trailing
 * slash (and legacy `?cf=` query param on `/kontakti/`) is normalized.
 * Listed here for 69-URL crawl audit completeness.
 */
export const CANONICAL_PASSTHROUGH_LEGACY_URLS = [
  "/",
  "/ekip/",
  "/dokumenti/",
  "/proekti/",
  "/sabitiya/",
  "/sabitiya/?page=1",
  "/sabitiya/?page=2",
  "/kontakti/",
  "/kontakti/?cf=1",
  "/kontakti/?cf=2",
  "/obshti-usloviya/",
  "/politika-za-lichni-danni/",
] as const;

/**
 * Explicit direct 1-hop HTTP 301 redirects for legacy trailing-slash routes
 * (used with `skipTrailingSlashRedirect: true` in `next.config.ts` so no
 * legacy URL ever bounces through a 308).
 */
export const TRAILING_SLASH_LEGACY_REDIRECT_MAP: ReadonlyArray<
  readonly [source: string, destination: string]
> = [
  // Tier 1 directory-like routes that also change canonical path
  ["/za-nas/", "/za-nas/koi-sme-nie"],
  ["/programa/", "/za-roditelite/dneven-rezhim"],
  ["/za-roditelite/", "/za-roditelite/priem"],
  ["/gallery/", "/galeriya"],

  // Canonical legacy trailing-slash pages
  ["/dokumenti/", "/dokumenti"],
  ["/proekti/", "/proekti"],
  ["/sabitiya/", "/sabitiya"],
  ["/ekip/", "/ekip"],
  ["/obshti-usloviya/", "/obshti-usloviya"],
  ["/politika-za-lichni-danni/", "/politika-za-lichni-danni"],
];

/**
 * Tier 1 — Exact legacy page URLs (from the 69 crawled URLs in site-audit.md)
 * that change path, drop `.html`, fix broken typos, or consolidate stubs.
 */
export const TIER_1_PAGE_REDIRECT_MAP: ReadonlyArray<
  readonly [source: string, destination: string]
> = [
  // За нас (section stub, static pages, duplicate team, stubs, broken footer link)
  ["/za-nas", "/za-nas/koi-sme-nie"],
  ["/za-nas/istoriya.html", "/za-nas/istoriya"],
  ["/za-nas/koi-sme-nie.html", "/za-nas/koi-sme-nie"],
  ["/za-nas/misiya-i-viziya.html", "/za-nas/misiya-i-viziya"],
  ["/za-nas/ekip.html", "/ekip"],
  ["/za-nas/karta-na-sayta.html", "/karta-na-sayta"],
  ["/za-nas/profil-na-kupuvacha.html", "/dokumenti/profil-na-kupuvacha"],
  ["/za-nas/proekti-arhiv.html", "/proekti"],
  ["/za-nas/materialna-baza.html", "/za-nas/koi-sme-nie"],

  // Екип — all 11 classroom groups
  ["/ekip/grupa-bonboncheta.html", "/ekip/grupa-bonboncheta"],
  ["/ekip/grupa-cvete.html", "/ekip/grupa-cvete"],
  ["/ekip/grupa-delfin.html", "/ekip/grupa-delfin"],
  ["/ekip/grupa-kalinka.html", "/ekip/grupa-kalinka"],
  ["/ekip/grupa-kambanka.html", "/ekip/grupa-kambanka"],
  ["/ekip/grupa-mecho-puh.html", "/ekip/grupa-mecho-puh"],
  ["/ekip/grupa-pinokio.html", "/ekip/grupa-pinokio"],
  ["/ekip/grupa-slanchice.html", "/ekip/grupa-slanchice"],
  ["/ekip/grupa-smehurani.html", "/ekip/grupa-smehurani"],
  ["/ekip/grupa-zdravec.html", "/ekip/grupa-zdravec"],
  ["/ekip/grupa-zvezdichka.html", "/ekip/grupa-zvezdichka"],

  // Програма (consolidated under /za-roditelite/dneven-rezhim)
  ["/programa", "/za-roditelite/dneven-rezhim"],
  ["/programa/dneven-rezhim.html", "/za-roditelite/dneven-rezhim"],
  ["/programa/sedmichna-programa.html", "/za-roditelite/dneven-rezhim"],

  // За родителите (incl. broken top-nav & footer links)
  ["/za-roditelite", "/za-roditelite/priem"],
  ["/za-roditelite/priem.html", "/za-roditelite/priem"],
  ["/za-roditelite/sedmichno-menyu.html", "/sedmichno-menyu"],
  ["/za-roditelite/sedmicno%20menu.html", "/sedmichno-menyu"],
  ["/za-roditelite/sedmicno menu.html", "/sedmichno-menyu"],
  [
    "/za-roditelite/praznichen-kalendar.html",
    "/za-roditelite/praznichen-kalendar",
  ],
  [
    "/za-roditelite/praznicen-calendar.html",
    "/za-roditelite/praznichen-kalendar",
  ],
  [
    "/za-roditelite/dopalnitelni-deynosti.html",
    "/za-roditelite/dopalnitelni-deynosti",
  ],
  [
    "/za-roditelite/roditelski-sreshti.html",
    "/za-roditelite/roditelski-sreshti",
  ],
  [
    "/za-roditelite/dokumenti-pri-postapvane.html",
    "/za-roditelite/dokumenti-pri-postapvane",
  ],
  [
    "/za-roditelite/pochivni-dni-i-vakancii.html",
    "/za-roditelite/praznichen-kalendar",
  ],

  // Документи categories
  ["/dokumenti/administrativni.html", "/dokumenti/administrativni"],
  ["/dokumenti/blanki.html", "/dokumenti/blanki"],
  ["/dokumenti/byudzhet-i-otcheti.html", "/dokumenti/byudzhet-i-otcheti"],
  [
    "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    "/dokumenti/dopalnitelni-obrazovatelni-deynosti",
  ],
  ["/dokumenti/obshtestven-savet.html", "/dokumenti/obshtestven-savet"],

  // Проекти
  ["/proekti/proekt.html", "/proekti/silen-start"],
  ["/proekti/proekt-sofiya-sportuva.html", "/proekti/sofiya-sportuva"],
  ["/proekti/proekt-bdp.html", "/proekti/bdp"],

  // Събития — all 13 legacy EventPosts mapped to clean Latin slugs
  [
    "/sabitiya/oktomvri-mesec-na-tikvata-simvol-na-plodorodieto-i-svetlinata.html",
    "/sabitiya/2026-10-21-mesec-na-tikvata",
  ],
  [
    "/sabitiya/chestvane-na-1-vi-noemvri-den-na-narodnite-buditelite-praznik-na-duhovnostta-znanieto-i-rodolyuyubieto-v-dg-52-ilindenche.html",
    "/sabitiya/2026-11-02-den-na-narodnite-buditeli",
  ],
  [
    "/sabitiya/01-06-2026g-parvi-yuni-den-na-deteto.html",
    "/sabitiya/2026-06-01-den-na-deteto",
  ],
  [
    "/sabitiya/24-05-2026g-denya-na-svetite-bratya-kiril-i-metodiy-praznik-na-balgarskata-azbuka-prosveta-i-kultura.html",
    "/sabitiya/2026-05-24-den-na-balgarskata-azbuka",
  ],
  [
    "/sabitiya/den-na-otvorenite-vrati.html",
    "/sabitiya/2026-04-29-den-na-otvorenite-vrati",
  ],
  [
    "/sabitiya/zlatna-esen-v-nashata-gradina.html",
    "/sabitiya/2025-11-13-zlatna-esen-v-nashata-gradina",
  ],
  ["/sabitiya/o.html", "/sabitiya/2025-08-19-obyava-dod-folknetika"],
  [
    "/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html",
    "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme",
  ],
  [
    "/sabitiya/22-mart-den-na-vodata.html",
    "/sabitiya/2025-03-22-den-na-vodata",
  ],
  [
    "/sabitiya/s-grizha-za-po-malkite.html",
    "/sabitiya/2025-04-03-s-grizha-za-po-malkite",
  ],
  [
    "/sabitiya/decata-po-sveta.html",
    "/sabitiya/2025-04-02-decata-po-sveta",
  ],
  [
    "/sabitiya/gosti-ot-chetvarta-grupa.html",
    "/sabitiya/2025-04-02-gosti-ot-chetvarta-grupa",
  ],
  [
    "/sabitiya/pozdrav-kam-rayon-ilinden.html",
    "/sabitiya/2024-12-19-pozdrav-kam-rayon-ilinden",
  ],

  // Галерия (index + 2 legacy albums; empty sportuva album redirected to project)
  ["/gallery", "/galeriya"],
  [
    "/gallery/decata-ot-chetvarta-grupa-zdravec.html",
    "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme#snimki",
  ],
  ["/gallery/proekt-sofiya-sportuva.html", "/proekti/sofiya-sportuva"],
  // The album duplicated this event's photos and was merged into it (#38).
  [
    "/galeriya/decata-ot-chetvarta-grupa-zdravec",
    "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme#snimki",
  ],
];

/**
 * Tier 1B — Old-site pages added after the #2 crawl audit (#33): the
 * admissions section (`/priem/`), the ДОД section (`/dod/`) and the two
 * hidden `/za-nas/*` duplicates removed in #40. Exact matches come before
 * the section catch-alls, and every bare and trailing-slash form lands in a
 * single hop (the generic `/:path+/` fallback would otherwise add a second).
 */
export const POST_AUDIT_PAGE_REDIRECT_MAP: ReadonlyArray<
  readonly [source: string, destination: string]
> = [
  // Прием (admissions) — `/priem/svobodni-mesta.html` lands on its section
  ["/priem/svobodni-mesta.html", "/za-roditelite/priem#svobodni-mesta"],
  ["/priem", "/za-roditelite/priem"],
  ["/priem/", "/za-roditelite/priem"],
  ["/priem/:path+", "/za-roditelite/priem"],
  ["/priem/:path+/", "/za-roditelite/priem"],

  // ДОД (additional educational activities)
  ["/dod", "/za-roditelite/dopalnitelni-deynosti"],
  ["/dod/", "/za-roditelite/dopalnitelni-deynosti"],
  ["/dod/:path+", "/za-roditelite/dopalnitelni-deynosti"],
  ["/dod/:path+/", "/za-roditelite/dopalnitelni-deynosti"],

  // Hidden duplicates of real pages (routes deleted in #40)
  ["/za-nas/profil-na-kupuvacha", "/dokumenti/profil-na-kupuvacha"],
  ["/za-nas/karta-na-sayta", "/karta-na-sayta"],

  // Broken relative link on the old „Профил на купувача“ page, which points
  // at `/uploads/dentity.eop.bg/Account/Login?...` instead of ЦАИС ЕОП.
  ["/uploads/dentity.eop.bg/:path*", "/dokumenti/profil-na-kupuvacha"],
];

/**
 * Tier 2C — Current Weekly Menu PDFs on the old site. A menu PDF is stale a
 * week later, so these land on the live Седмично меню instead of an R2 copy.
 * Map any newer menu download found by the cutover re-crawl here
 * (see `docs/LAUNCH-RUNBOOK.md`).
 */
export const CURRENT_MENU_DOWNLOAD_IDS: readonly number[] = [
  182, 183, 184, 189, 190,
];

export const CURRENT_MENU_DESTINATION = "/sedmichno-menyu";

/**
 * Tier 2A — Exact legacy `/download-{id}` endpoints (37 working + broken 151)
 * mapped to R2 object paths under `media.ilindenche.net`. `/download-168/`
 * (Стратегия 2026 – 2029, withdrawn until the document is finished) falls
 * through to the Document library.
 */
export const TIER_2_DOWNLOAD_MAP: ReadonlyArray<
  readonly [downloadId: number, r2Path: string]
> = [
  // Administrative & historical docs
  [4, "/documents/strategiya-2023-2028.pdf"],
  [5, "/documents/pravilnik-za-deynostta-2024-2025.pdf"],
  [169, "/documents/pravilnik-za-deynostta-2026-2027.pdf"],
  [170, "/documents/etichen-kodeks-2026-2027.pdf"],

  // Parent absence forms (Бланки)
  [178, "/documents/zayavlenie-otsastvie-ii-iv-grupa.pdf"],
  [179, "/documents/zayavlenie-otsastvie-yaslena-i-grupa.pdf"],

  // Budget & quarterly reports (Бюджет и отчети)
  [7, "/documents/byudzhet-2023-2024.pdf"],
  [8, "/documents/otchet-q1-2024.pdf"],
  [9, "/documents/otchet-q2-2024.pdf"],
  [10, "/documents/otchet-q3-2024.pdf"],
  [11, "/documents/otchet-q4-2024.pdf"],
  [48, "/documents/otchet-q1-2025.pdf"],
  [58, "/documents/otchet-q2-2025.pdf"],
  [98, "/documents/otchet-q3-2025.pdf"],
  [162, "/documents/otchet-q2-2026.pdf"],
  [171, "/documents/otchet-q3-2026.pdf"],

  // Additional educational activities (ДОД)
  [57, "/documents/obyava-dod-folknetika-2025.pdf"],
  [67, "/documents/zapoved-dod-folknetika-2025.pdf"],
  [163, "/documents/pridruzhitelno-pismo-dod-2026.pdf"],
  [164, "/documents/obyava-dod-angliyski-ezik-2026.pdf"],
  [165, "/documents/obyava-dod-prilozhni-izkustva-2026.pdf"],
  [166, "/documents/protokol-1-dod-2026.pdf"],
  [167, "/documents/zapoved-dod-2026-10-12.pdf"],
  // The old site re-uploaded four of these as new downloads (byte-identical)
  [185, "/documents/zapoved-dod-2026-10-12.pdf"],
  [186, "/documents/pridruzhitelno-pismo-dod-2026.pdf"],
  [187, "/documents/obyava-dod-prilozhni-izkustva-2026.pdf"],
  [188, "/documents/obyava-dod-angliyski-ezik-2026.pdf"],

  // Workshop presentation & broken admissions agreement link (404 -> working copy)
  [17, "/documents/agresiyata-i-tolerantnost.pptx"],
  [151, "/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf"],

  // Historical Weekly Menu PDFs (9 files)
  [154, "/menus/2026-06-08-detska-gradina.pdf"],
  [155, "/menus/2026-06-08-yasla.pdf"],
  [156, "/menus/2026-06-15-detska-gradina.pdf"],
  [157, "/menus/2026-06-15-yasla.pdf"],
  [158, "/menus/2026-06-22-detska-gradina.pdf"],
  [159, "/menus/2026-06-22-yasla.pdf"],
  [160, "/menus/2026-06-29-detska-gradina.pdf"],
  [180, "/menus/2026-12-07-detska-gradina.pdf"],
  [181, "/menus/2026-12-07-yasla.pdf"],
];

export const UPLOADS_MODEL_FILENAME =
  "Модел за работа със семействата и правила за адаптация на децата в периода на прехода от семейната среда към условията на детска градина.pdf";
export const UPLOADS_AGREEMENT_FILENAME =
  "Споразумение за възпитание, социализиране, обучение и отглеждане на дете ДГ № 52 ИЛИНДЕНЧЕ(3)(1).pdf";

/**
 * Escapes characters that have special meaning in path-to-regexp (such as `(` and `)`).
 */
function escapePathToRegexpLiteral(pathname: string): string {
  return pathname.replace(/[()+*?{}]/g, "\\$&");
}

/**
 * Generates all path-to-regexp `source` variants a browser, crawler, or HTTP
 * client may send for a Cyrillic `/uploads/*.pdf` filename:
 * 1. Decoded UTF-8 Cyrillic (escaped literal parens)
 * 2. RFC 3986 / WHATWG `encodeURI` (percent-encoded Cyrillic, literal `,` and escaped literal `(` `)`)
 * 3. `encodeURIComponent` (percent-encoded Cyrillic & `%2C`, escaped literal `(` `)`)
 * 4. `encodeURI` with `%28`/`%29`
 * 5. `encodeURIComponent` with `%28`/`%29`
 */
function buildUploadSourceVariants(filename: string): string[] {
  const candidates = [
    escapePathToRegexpLiteral(`/uploads/${filename}`),
    escapePathToRegexpLiteral(`/uploads/${encodeURI(filename)}`),
    escapePathToRegexpLiteral(`/uploads/${encodeURIComponent(filename)}`),
    `/uploads/${encodeURI(filename)
      .replace(/\(/g, "%28")
      .replace(/\)/g, "%29")}`,
    `/uploads/${encodeURIComponent(filename)
      .replace(/\(/g, "%28")
      .replace(/\)/g, "%29")}`,
  ];
  return [...new Set(candidates)];
}

/**
 * Tier 2B — Both direct Cyrillic `/uploads/*.pdf` paths across decoded,
 * RFC 3986 literal-parentheses, and fully percent-encoded forms.
 */
export const TIER_2_UPLOAD_MAP: ReadonlyArray<
  readonly [source: string, r2Path: string]
> = [
  ...buildUploadSourceVariants(UPLOADS_MODEL_FILENAME).map(
    (source) =>
      [source, "/documents/model-rabota-semeystvata-adaptatsiya.pdf"] as const
  ),
  ...buildUploadSourceVariants(UPLOADS_AGREEMENT_FILENAME).map(
    (source) =>
      [source, "/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf"] as const
  ),
];

/**
 * Tier 3 — Wildcard catch-alls (MUST always be appended AFTER Tier 1 & Tier 2
 * exact matches so specific events, albums, and downloads resolve first).
 */
export const TIER_3_WILDCARD_REDIRECT_MAP: ReadonlyArray<
  readonly [source: string, destination: string]
> = [
  ["/sabitiya/:slug*.html", "/sabitiya"],
  ["/gallery/:slug*.html", "/galeriya"],
  ["/download-:id", "/dokumenti"],
  ["/download-:id/", "/dokumenti"],
];

/**
 * Strips legacy `?cf=` query parameters from `/kontakti` and `/kontakti/`
 * with a direct 1-hop HTTP 301 redirect to `/kontakti` (Next.js `redirects()`
 * always forwards incoming query params, so `src/middleware.ts` invokes this
 * helper to strip `?cf=` cleanly without creating a redirect loop).
 */
export function resolveLegacyQueryStripRedirect(
  pathname: string,
  searchParams: URLSearchParams
): { destination: string; statusCode: 301 } | null {
  if (
    (pathname === "/kontakti" || pathname === "/kontakti/") &&
    searchParams.has("cf")
  ) {
    const cleaned = new URLSearchParams(searchParams);
    cleaned.delete("cf");
    const qs = cleaned.toString();
    return {
      destination: qs ? `/kontakti?${qs}` : "/kontakti",
      statusCode: 301,
    };
  }
  return null;
}

/** True for a source without parameters or wildcards (`/a/b`, `/a.html`). */
function isExactSource(source: string): boolean {
  return !/[:*()?+]/.test(source);
}

/**
 * Each exact source in `pairs` followed by its trailing-slash form (unless
 * that form is listed already), so `/x/` lands in one hop instead of
 * bouncing through the generic `/:path+/` fallback first.
 */
export function withTrailingSlashForms(
  pairs: ReadonlyArray<readonly [source: string, destination: string]>,
  /** Sources listed elsewhere (e.g. `TRAILING_SLASH_LEGACY_REDIRECT_MAP`). */
  otherSources: Iterable<string> = []
): Array<readonly [source: string, destination: string]> {
  const listed = new Set([...pairs.map(([source]) => source), ...otherSources]);
  return pairs.flatMap(([source, destination]) => {
    const slashed = `${source}/`;
    if (
      source === "/" ||
      source.endsWith("/") ||
      !isExactSource(source) ||
      listed.has(slashed)
    ) {
      return [[source, destination] as const];
    }
    return [[source, destination] as const, [slashed, destination] as const];
  });
}

/**
 * Short addresses for the editor that are easy to say and type, e.g.
 * `ilindenche.net/redaktor`. Temporary (307), so browsers don't cache them and
 * the target can change. Listed after the legacy redirects in `next.config.ts`:
 * `www.` is moved to the apex first, and `/redaktor/` loses its slash there.
 */
export const EDITOR_SHORTCUT_PATHS = ["/redaktor"] as const;

export function getEditorShortcutRedirects(): Redirect[] {
  return EDITOR_SHORTCUT_PATHS.map((source) => ({
    source,
    destination: "/admin",
    permanent: false,
  }));
}

/**
 * Pure 4-tier HTTP 301 redirect generator for `next.config.ts`.
 *
 * Order:
 * 1. Tier 4 — Host canonicalization (`www.ilindenche.net` -> `https://ilindenche.net/:path*`)
 * 2. Tier 1 — Exact legacy page URLs, post-audit pages (`/priem/`, `/dod/`)
 *    + explicit trailing-slash legacy redirects
 * 3. Tier 2 — Exact `/download-{id}` & `/download-{id}/` (35 IDs) & `/uploads/*.pdf` -> R2 CDN,
 *    plus current Weekly Menu downloads -> `/sedmichno-menyu`
 * 4. Tier 3 — Wildcard catch-alls for unknown legacy `.html` / `/download-*` URLs
 * 5. Fallback trailing-slash normalization (`/:path+/` -> `/:path+`, 301) for any other path
 */
export function getLegacyRedirects(options: RedirectOptions = {}): Redirect[] {
  const mediaCdnUrl = (
    options.mediaCdnUrl ||
    process.env.NEXT_PUBLIC_S3_CDN_URL ||
    DEFAULT_MEDIA_CDN_URL
  ).replace(/\/$/, "");

  const siteUrl = (
    options.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    DEFAULT_SITE_URL
  ).replace(/\/$/, "");

  const tier4HostRedirects: Redirect[] = [
    {
      source: "/:path*",
      has: [
        {
          type: "host",
          value: "www.ilindenche.net",
        },
      ],
      destination: `${siteUrl}/:path*`,
      statusCode: 301,
    },
  ];

  const explicitTrailingSlashSources = [
    ...TRAILING_SLASH_LEGACY_REDIRECT_MAP.map(([source]) => source),
    "/kontakti/",
  ];

  const tier1PageRedirects: Redirect[] = withTrailingSlashForms(
    TIER_1_PAGE_REDIRECT_MAP,
    explicitTrailingSlashSources
  ).map(
    ([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    })
  );

  const postAuditPageRedirects: Redirect[] = withTrailingSlashForms(
    POST_AUDIT_PAGE_REDIRECT_MAP,
    explicitTrailingSlashSources
  ).map(
    ([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    })
  );

  const trailingSlashLegacyRedirects: Redirect[] = [
    ...TRAILING_SLASH_LEGACY_REDIRECT_MAP.map(([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    })),
    // `/kontakti/` without `?cf=` gets a direct 301 here;
    // `/kontakti/?cf=1` and `/kontakti?cf=1` fall through to `src/middleware.ts`
    // so `?cf=` is stripped in a single 1-hop 301 to `/kontakti`.
    {
      source: "/kontakti/",
      missing: [{ type: "query", key: "cf" }],
      destination: "/kontakti",
      statusCode: 301,
    },
  ];

  const tier2DownloadRedirects: Redirect[] = TIER_2_DOWNLOAD_MAP.flatMap(
    ([downloadId, r2Path]) => [
      {
        source: `/download-${downloadId}`,
        destination: `${mediaCdnUrl}${r2Path}`,
        statusCode: 301,
      },
      {
        source: `/download-${downloadId}/`,
        destination: `${mediaCdnUrl}${r2Path}`,
        statusCode: 301,
      },
    ]
  );

  const currentMenuDownloadRedirects: Redirect[] =
    CURRENT_MENU_DOWNLOAD_IDS.flatMap((downloadId) => [
      {
        source: `/download-${downloadId}`,
        destination: CURRENT_MENU_DESTINATION,
        statusCode: 301,
      },
      {
        source: `/download-${downloadId}/`,
        destination: CURRENT_MENU_DESTINATION,
        statusCode: 301,
      },
    ]);

  const tier2UploadRedirects: Redirect[] = TIER_2_UPLOAD_MAP.map(
    ([source, r2Path]) => ({
      source,
      destination: `${mediaCdnUrl}${r2Path}`,
      statusCode: 301,
    })
  );

  const tier3WildcardRedirects: Redirect[] = TIER_3_WILDCARD_REDIRECT_MAP.map(
    ([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    })
  );

  const trailingSlashFallbackRedirect: Redirect[] = [
    {
      source: "/:path+/",
      missing: [{ type: "query", key: "cf" }],
      destination: "/:path+",
      statusCode: 301,
    },
  ];

  return [
    ...tier4HostRedirects,
    ...tier1PageRedirects,
    ...postAuditPageRedirects,
    ...trailingSlashLegacyRedirects,
    ...tier2DownloadRedirects,
    ...currentMenuDownloadRedirects,
    ...tier2UploadRedirects,
    ...tier3WildcardRedirects,
    ...trailingSlashFallbackRedirect,
  ];
}
