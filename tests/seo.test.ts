import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/components/seo/JsonLd";
import { getAllEvents, getSiteSettings } from "@/lib/content";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildArticleJsonLd,
  buildPreschoolJsonLd,
  contentTitle,
  pageOpenGraph,
  parseBgAddress,
  parseWorkingHours,
  pickShareImage,
} from "@/lib/seo";

describe("contentTitle", () => {
  it("drops the site suffix when the title already names the kindergarten", () => {
    const title =
      "Честване на 1 ноември – Ден на народните будители в ДГ № 52 „Илинденче“";
    expect(contentTitle(title)).toEqual({ absolute: title });
  });

  it("keeps the layout template for other titles", () => {
    expect(contentTitle("Ден на детето")).toBe("Ден на детето");
  });

  it("never produces a doubled name for any Събитие", () => {
    for (const event of getAllEvents()) {
      const value = contentTitle(event.title);
      const full =
        typeof value === "string" ? `${value} – ${SITE_NAME}` : JSON.stringify(value);
      expect(full.split("Илинденче").length - 1).toBeLessThanOrEqual(1);
    }
  });
});

describe("absoluteUrl", () => {
  it("prefixes paths with the canonical origin and keeps absolute URLs", () => {
    expect(absoluteUrl("/sabitiya/x")).toBe("https://ilindenche.net/sabitiya/x");
    expect(absoluteUrl("/")).toBe("https://ilindenche.net");
    expect(absoluteUrl("https://media.ilindenche.net/a.jpg")).toBe(
      "https://media.ilindenche.net/a.jpg"
    );
  });
});

describe("pickShareImage", () => {
  const photos = [{ src: "https://media.ilindenche.net/p/01.jpg", alt: "Снимка 1" }];

  it("prefers the cover, then the first photo, else nothing", () => {
    expect(pickShareImage("https://media.ilindenche.net/c.jpg", "Корица", photos)).toEqual({
      url: "https://media.ilindenche.net/c.jpg",
      alt: "Корица",
    });
    expect(pickShareImage(undefined, "Корица", photos)).toEqual({
      url: "https://media.ilindenche.net/p/01.jpg",
      alt: "Снимка 1",
    });
    expect(pickShareImage(undefined, "Корица", [])).toBeUndefined();
  });
});

describe("pageOpenGraph", () => {
  it("repeats siteName and locale and sets an absolute url", () => {
    const og = pageOpenGraph({
      path: "/sabitiya/den-na-deteto",
      type: "article",
      publishedTime: "2026-06-01",
      image: { url: "https://media.ilindenche.net/c.jpg", alt: "Корица" },
    });
    expect(og).toMatchObject({
      type: "article",
      publishedTime: "2026-06-01",
      url: "https://ilindenche.net/sabitiya/den-na-deteto",
      siteName: SITE_NAME,
      locale: "bg_BG",
      images: [{ url: "https://media.ilindenche.net/c.jpg", alt: "Корица" }],
    });
  });

  it("falls back to the site-wide share image", () => {
    const og = pageOpenGraph({ path: "/proekti/x" });
    expect(og).toMatchObject({ type: "website", images: [DEFAULT_OG_IMAGE] });
  });
});

describe("parseWorkingHours", () => {
  it("reads the format used in content/settings/site.json", () => {
    expect(parseWorkingHours("07:00 – 19:00 ч. (понеделник – петък)")).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "https://schema.org/Monday",
        "https://schema.org/Tuesday",
        "https://schema.org/Wednesday",
        "https://schema.org/Thursday",
        "https://schema.org/Friday",
      ],
      opens: "07:00",
      closes: "19:00",
    });
  });

  it("returns nothing for text it cannot read", () => {
    expect(parseWorkingHours("по договаряне")).toBeUndefined();
    expect(parseWorkingHours("07:00 – 19:00 ч. (петък – понеделник)")).toBeUndefined();
  });
});

describe("parseBgAddress", () => {
  it("splits city and postal code from the street", () => {
    expect(parseBgAddress("ж.к. Света Троица, ул. „Пловдив“ № 25, гр. София 1309")).toEqual({
      "@type": "PostalAddress",
      streetAddress: "ж.к. Света Троица, ул. „Пловдив“ № 25",
      addressLocality: "София",
      postalCode: "1309",
      addressCountry: "BG",
    });
  });
});

describe("buildPreschoolJsonLd", () => {
  it("uses only facts from site settings, with both buildings", () => {
    const settings = getSiteSettings();
    const data = buildPreschoolJsonLd(settings);
    expect(data["@type"]).toBe("Preschool");
    expect(data.name).toBe(settings.kindergartenName);
    expect(data.email).toBe(settings.email);
    const locations = data.location as Array<Record<string, unknown>>;
    expect(locations).toHaveLength(2);
    expect(locations.map((place) => place.telephone)).toEqual([
      settings.building1.phone,
      settings.building2.phone,
    ]);
    for (const place of locations) {
      expect(place.openingHoursSpecification).toBeDefined();
    }
  });
});

describe("buildArticleJsonLd / serializeJsonLd", () => {
  it("builds an Article and escapes `<` in editor text", () => {
    const data = buildArticleJsonLd({
      path: "/sabitiya/x",
      title: "Заглавие </script><script>alert(1)</script>",
      datePublished: "2026-06-01",
      settings: getSiteSettings(),
    });
    expect(data).toMatchObject({
      "@type": "Article",
      url: "https://ilindenche.net/sabitiya/x",
      datePublished: "2026-06-01",
      image: [absoluteUrl(DEFAULT_OG_IMAGE.url)],
    });
    const json = serializeJsonLd(data);
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)).toEqual(data);
  });
});
