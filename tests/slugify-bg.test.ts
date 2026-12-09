import { describe, expect, it } from "vitest";
import { slugifyBg, slugifyDatedBg } from "@/lib/slugify-bg";

describe("slugifyBg — Bulgarian Cyrillic → Latin transliteration", () => {
  it("transliterates the full Bulgarian alphabet per official rules", () => {
    expect(slugifyBg("абвгдежзийклмнопрстуфхцчшщъьюя")).toBe(
      "abvgdezhziyklmnoprstufhtschshshtayyuya"
    );
  });

  it("handles uppercase Cyrillic, Bulgarian quotes, and punctuation", () => {
    expect(slugifyBg("ДГ № 52 „Илинденче“ – София")).toBe(
      "dg-52-ilindenche-sofiya"
    );
    expect(slugifyBg("Група „Мечо Пух“")).toBe("grupa-mecho-puh");
    expect(slugifyBg("Щастлив, чудесен „Юни“!")).toBe(
      "shtastliv-chudesen-yuni"
    );
  });

  it("strips leading/trailing hyphens and collapses whitespace & symbols", () => {
    expect(slugifyBg("  --- Празник на тиквата (2026) ---  ")).toBe(
      "praznik-na-tikvata-2026"
    );
  });

  it("normalizes Latin diacritics and preserves ASCII alphanumeric slugs", () => {
    expect(slugifyBg("Café & Café 2026")).toBe("cafe-cafe-2026");
  });

  it("returns empty string for empty or punctuation-only input", () => {
    expect(slugifyBg("")).toBe("");
    expect(slugifyBg("„“!?—")).toBe("");
  });
});

describe("slugifyDatedBg — dated EventPost filenames", () => {
  it("prefixes YYYY-MM-DD from an ISO date or full ISO timestamp", () => {
    expect(
      slugifyDatedBg("2026-11-02", "Ден на народните будители")
    ).toBe("2026-11-02-den-na-narodnite-buditeli");

    expect(
      slugifyDatedBg(
        "2026-10-21T09:30:00.000Z",
        "Октомври – месец на тиквата!"
      )
    ).toBe("2026-10-21-oktomvri-mesets-na-tikvata");
  });

  it("falls back to today's ISO date when dateIso is undefined or invalid", () => {
    const slug = slugifyDatedBg(undefined, "Първи юни");
    expect(slug).toMatch(/^\d{4}-\d{2}-\d{2}-parvi-yuni$/);

    const invalidDateSlug = slugifyDatedBg("not-a-date", "Пролет");
    expect(invalidDateSlug).toMatch(/^\d{4}-\d{2}-\d{2}-prolet$/);
  });

  it("returns just the date when title produces an empty slug", () => {
    expect(slugifyDatedBg("2026-06-01", "!!!")).toBe("2026-06-01");
  });
});
