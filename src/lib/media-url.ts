/**
 * Media URL helpers shared by the site (server) and the TinaCMS admin (browser).
 * Keep this module free of Node-only imports.
 *
 * Content in Git always stores the canonical `https://media.ilindenche.net/...`
 * origin. During staging, the media handler hands out uploads under the
 * temporary R2 public development URL (`https://pub-<id>.r2.dev/...`), which
 * is disabled at launch, so those URLs must never be persisted as-is.
 */

export const CANONICAL_MEDIA_ORIGIN = "https://media.ilindenche.net";

const R2_DEV_ORIGIN_RE = /https:\/\/pub-[a-z0-9]+\.r2\.dev(?=\/)/gi;

function getCdnOverride(): string | undefined {
  const override = process.env.NEXT_PUBLIC_S3_CDN_URL?.trim().replace(/\/+$/, "");
  return override && override !== CANONICAL_MEDIA_ORIGIN ? override : undefined;
}

/**
 * Replaces every `https://pub-<id>.r2.dev` origin in a string (a single URL,
 * Markdown, or any text) with the canonical `media.ilindenche.net` origin.
 */
export function toCanonicalMediaUrls(text: string): string {
  return text.replace(R2_DEV_ORIGIN_RE, CANONICAL_MEDIA_ORIGIN);
}

/**
 * Deep-copies a value, canonicalising R2 development URLs in every string.
 * Used on TinaCMS form values (including rich-text ASTs) before they are saved.
 */
export function canonicalizeMediaUrls<T>(value: T): T {
  if (typeof value === "string") {
    return toCanonicalMediaUrls(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeMediaUrls(item)) as T;
  }
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, canonicalizeMediaUrls(item)])
    ) as T;
  }
  return value;
}

/**
 * Resolves a stored media URL for rendering: canonicalises any R2 development
 * origin, then points canonical URLs at `NEXT_PUBLIC_S3_CDN_URL` (e.g. the
 * `*.r2.dev` staging URL) when it differs from the canonical origin. At launch
 * the env var flips to `media.ilindenche.net` and every URL stays valid.
 */
export function resolveMediaCdnUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  const canonical = toCanonicalMediaUrls(url);
  const override = getCdnOverride();
  if (override && canonical.startsWith(`${CANONICAL_MEDIA_ORIGIN}/`)) {
    return `${override}${canonical.slice(CANONICAL_MEDIA_ORIGIN.length)}`;
  }
  return canonical;
}

export function rewriteMediaUrlsInMarkdown(markdown: string): string {
  const canonical = toCanonicalMediaUrls(markdown);
  const override = getCdnOverride();
  return override
    ? canonical.replaceAll(`${CANONICAL_MEDIA_ORIGIN}/`, `${override}/`)
    : canonical;
}

/**
 * Remote hosts the image optimizer may read: the canonical media address and,
 * until launch, the temporary one in `NEXT_PUBLIC_S3_CDN_URL`. Once that
 * variable holds the canonical address, nothing else is allowed.
 */
export function getImageRemotePatterns(): {
  protocol: "http" | "https";
  hostname: string;
}[] {
  return [CANONICAL_MEDIA_ORIGIN, getCdnOverride()].flatMap((origin) => {
    if (!origin || !URL.canParse(origin)) return [];
    const { protocol, hostname } = new URL(origin);
    return [
      { protocol: protocol === "http:" ? "http" : "https", hostname } as const,
    ];
  });
}
