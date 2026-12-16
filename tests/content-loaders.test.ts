import { describe, expect, it } from "vitest";
import {
  getAlbumBySlug,
  getDocumentBySlug,
  getEventBySlug,
  getGroupBySlug,
  getProjectBySlug,
  getStaticPageBySlug,
  getWeeklyMenuBySlug,
  isSafeSlug,
  resolveImageAlt,
  resolveMediaCdnUrl,
  rewriteMediaUrlsInMarkdown,
} from "@/lib/content";

describe("Typed filesystem content loaders", () => {
  it("provides automatic WCAG 1.1.1 Bulgarian alt fallback", () => {
    expect(resolveImageAlt("Деца рисуват", "Есен")).toBe("Деца рисуват");
    expect(resolveImageAlt(undefined, "Ден на детето")).toContain(
      "Ден на детето"
    );
  });

  it("rejects path traversal and unsafe slugs across all get*BySlug loaders", () => {
    expect(isSafeSlug("grupa-mecho-puh")).toBe(true);
    expect(isSafeSlug("2026-12-07")).toBe(true);
    expect(isSafeSlug("../settings/site")).toBe(false);
    expect(isSafeSlug("../../package")).toBe(false);
    expect(isSafeSlug("foo/bar")).toBe(false);
    expect(isSafeSlug("foo\\bar")).toBe(false);
    expect(isSafeSlug("%2e%2e%2fsettings")).toBe(false);
    expect(isSafeSlug("")).toBe(false);
    expect(isSafeSlug("-leading-dash")).toBe(false);

    expect(getGroupBySlug("../settings/site")).toBeNull();
    expect(getEventBySlug("../../package")).toBeNull();
    expect(getWeeklyMenuBySlug("../settings/site")).toBeNull();
    expect(getDocumentBySlug("../settings/site")).toBeNull();
    expect(getProjectBySlug("../pages/priem")).toBeNull();
    expect(getAlbumBySlug("../settings/site")).toBeNull();
    expect(getStaticPageBySlug("../events/2026-06-01-den-na-deteto")).toBeNull();
  });

  it("rewrites canonical media.ilindenche.net URLs when NEXT_PUBLIC_S3_CDN_URL points to staging r2.dev", () => {
    const prev = process.env.NEXT_PUBLIC_S3_CDN_URL;
    try {
      process.env.NEXT_PUBLIC_S3_CDN_URL = "https://pub-test123.r2.dev/";
      expect(
        resolveMediaCdnUrl("https://media.ilindenche.net/documents/test.pdf")
      ).toBe("https://pub-test123.r2.dev/documents/test.pdf");
      expect(
        resolveMediaCdnUrl("https://kg.sofia.bg/")
      ).toBe("https://kg.sofia.bg/");
      expect(
        rewriteMediaUrlsInMarkdown(
          "Изтеглете [PDF](https://media.ilindenche.net/menus/a.pdf)"
        )
      ).toBe("Изтеглете [PDF](https://pub-test123.r2.dev/menus/a.pdf)");
    } finally {
      if (prev === undefined) {
        delete process.env.NEXT_PUBLIC_S3_CDN_URL;
      } else {
        process.env.NEXT_PUBLIC_S3_CDN_URL = prev;
      }
    }
  });
});
