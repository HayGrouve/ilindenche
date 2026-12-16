import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CANONICAL_MEDIA_ORIGIN,
  canonicalizeMediaUrls,
  getImageRemotePatterns,
  resolveMediaCdnUrl,
  rewriteMediaUrlsInMarkdown,
  toCanonicalMediaUrls,
} from "../src/lib/media-url";

const STAGING = "https://pub-1936278875174a0bbcd866a5073ab188.r2.dev";

describe("media-url — canonical storage of R2 staging uploads", () => {
  let prevCdn: string | undefined;

  beforeEach(() => {
    prevCdn = process.env.NEXT_PUBLIC_S3_CDN_URL;
  });

  afterEach(() => {
    if (prevCdn === undefined) {
      delete process.env.NEXT_PUBLIC_S3_CDN_URL;
    } else {
      process.env.NEXT_PUBLIC_S3_CDN_URL = prevCdn;
    }
  });

  it("lets the image optimizer read only this project's own addresses", () => {
    process.env.NEXT_PUBLIC_S3_CDN_URL = `${STAGING}/`;
    expect(getImageRemotePatterns()).toEqual([
      { protocol: "https", hostname: "media.ilindenche.net" },
      { protocol: "https", hostname: new URL(STAGING).hostname },
    ]);
    // After launch the variable holds the canonical address.
    for (const value of [CANONICAL_MEDIA_ORIGIN, "", "не е адрес"]) {
      process.env.NEXT_PUBLIC_S3_CDN_URL = value;
      expect(getImageRemotePatterns()).toEqual([
        { protocol: "https", hostname: "media.ilindenche.net" },
      ]);
    }
  });

  it("rewrites every r2.dev origin in a string to media.ilindenche.net", () => {
    expect(toCanonicalMediaUrls(`${STAGING}/events/a.webp`)).toBe(
      `${CANONICAL_MEDIA_ORIGIN}/events/a.webp`
    );
    expect(
      toCanonicalMediaUrls(
        `![a](${STAGING}/albums/a.webp) и [PDF](https://pub-abc.r2.dev/documents/b.pdf)`
      )
    ).toBe(
      `![a](${CANONICAL_MEDIA_ORIGIN}/albums/a.webp) и [PDF](${CANONICAL_MEDIA_ORIGIN}/documents/b.pdf)`
    );
  });

  it("leaves unrelated URLs and look-alike hosts untouched", () => {
    for (const url of [
      "https://kg.sofia.bg/",
      "https://app.eop.bg/today/123",
      "https://pub-abc.r2.dev.example.com/x.webp",
      "https://evil.com/?u=https://pub-abc.r2.devx/x",
      "/za-roditelite/priem",
    ]) {
      expect(toCanonicalMediaUrls(url)).toBe(url);
    }
  });

  it("deep-canonicalises TinaCMS form values without mutating them", () => {
    const values = {
      title: "Коледа",
      coverImage: `${STAGING}/events/cover.webp`,
      gallery: [
        { src: `${STAGING}/events/1.webp`, caption: "Група „Звездичка“" },
        { src: `${CANONICAL_MEDIA_ORIGIN}/events/2.webp` },
      ],
      body: {
        type: "root",
        children: [
          { type: "a", url: `${STAGING}/documents/zapoved.pdf`, children: [{ type: "text", text: "Заповед" }] },
        ],
      },
      archived: false,
      order: 3,
      empty: null,
    };
    const snapshot = structuredClone(values);

    const result = canonicalizeMediaUrls(values);

    expect(values).toEqual(snapshot);
    expect(result.coverImage).toBe(`${CANONICAL_MEDIA_ORIGIN}/events/cover.webp`);
    expect(result.gallery[0]).toEqual({
      src: `${CANONICAL_MEDIA_ORIGIN}/events/1.webp`,
      caption: "Група „Звездичка“",
    });
    expect(result.gallery[1].src).toBe(`${CANONICAL_MEDIA_ORIGIN}/events/2.webp`);
    expect(result.body.children[0].url).toBe(`${CANONICAL_MEDIA_ORIGIN}/documents/zapoved.pdf`);
    expect(result.archived).toBe(false);
    expect(result.order).toBe(3);
    expect(result.empty).toBeNull();
  });

  it("renders stored r2.dev URLs through the current CDN on staging", () => {
    process.env.NEXT_PUBLIC_S3_CDN_URL = `${STAGING}/`;
    expect(resolveMediaCdnUrl("https://pub-old.r2.dev/events/a.webp")).toBe(
      `${STAGING}/events/a.webp`
    );
    expect(resolveMediaCdnUrl(`${CANONICAL_MEDIA_ORIGIN}/events/a.webp`)).toBe(
      `${STAGING}/events/a.webp`
    );
  });

  it("renders stored r2.dev URLs on media.ilindenche.net after launch", () => {
    process.env.NEXT_PUBLIC_S3_CDN_URL = CANONICAL_MEDIA_ORIGIN;
    expect(resolveMediaCdnUrl(`${STAGING}/documents/b.pdf`)).toBe(
      `${CANONICAL_MEDIA_ORIGIN}/documents/b.pdf`
    );
    expect(rewriteMediaUrlsInMarkdown(`[PDF](${STAGING}/documents/b.pdf)`)).toBe(
      `[PDF](${CANONICAL_MEDIA_ORIGIN}/documents/b.pdf)`
    );

    delete process.env.NEXT_PUBLIC_S3_CDN_URL;
    expect(resolveMediaCdnUrl(`${STAGING}/events/a.webp`)).toBe(
      `${CANONICAL_MEDIA_ORIGIN}/events/a.webp`
    );
    expect(resolveMediaCdnUrl(undefined)).toBeUndefined();
  });
});
