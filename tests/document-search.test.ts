import { describe, expect, it } from "vitest";
import {
  buildLibraryHref,
  documentMatchesQuery,
  parseSearchQuery,
  stemBg,
  tokenizeBg,
} from "@/components/documents/document-search";
import { getAllDocuments } from "@/lib/content";

describe("Bulgarian search helpers", () => {
  it("tokenizes on any non-letter, non-digit and lowercases", () => {
    expect(tokenizeBg("Бюджет  2024/2025 г., „Отчет“")).toEqual([
      "бюджет",
      "2024",
      "2025",
      "г",
      "отчет",
    ]);
  });

  it("strips one common ending so plural and articled forms meet", () => {
    expect(stemBg("отчети")).toBe(stemBg("отчет"));
    expect(stemBg("отчетът")).toBe(stemBg("отчет"));
    expect(stemBg("заявленията")).toBe(stemBg("заявление"));
    expect(stemBg("отчета")).toBe(stemBg("отчет"));
    expect(stemBg("бюджета")).toBe(stemBg("бюджет"));
    expect(stemBg("групата")).toBe(stemBg("група"));
    expect(stemBg("групи")).toBe(stemBg("група"));
    expect(stemBg("документите")).toBe(stemBg("документ"));
    expect(stemBg("отсъствия")).toBe(stemBg("отсъствие"));
    expect(stemBg("бланки")).toBe("бланк");
  });

  it("never shortens a stem below 3 letters and leaves numbers alone", () => {
    expect(stemBg("за")).toBe("за");
    expect(stemBg("ода")).toBe("ода");
    expect(stemBg("2025")).toBe("2025");
  });

  it("parses a query into unique stemmed terms", () => {
    expect(parseSearchQuery("  ")).toEqual([]);
    expect(parseSearchQuery("Отчети отчет 2025")).toEqual(["отчет", "2025"]);
  });

  it("builds library links that keep q and archive", () => {
    expect(
      buildLibraryHref("/dokumenti/blanki", { query: "", showArchived: false })
    ).toBe("/dokumenti/blanki");
    expect(
      buildLibraryHref("/dokumenti", {
        query: " бюджет 2025 ",
        showArchived: true,
      })
    ).toBe("/dokumenti?q=%D0%B1%D1%8E%D0%B4%D0%B6%D0%B5%D1%82+2025&archive=1");
  });
});

describe("Document search against the seeded library", () => {
  const all = getAllDocuments({ includeArchived: true });
  const search = (query: string) =>
    all.filter((doc) => documentMatchesQuery(doc, parseSearchQuery(query)));

  it("„заявление отсъствие“ finds both absence forms", () => {
    const hits = search("заявление отсъствие");
    expect(hits.map((d) => d.slug).sort()).toEqual([
      "zayavlenie-otsastvie-ii-iv-grupa",
      "zayavlenie-otsastvie-yaslena-i-grupa",
    ]);
  });

  it("„бюджет 2025“ finds the three 2025 budget reports", () => {
    const hits = search("бюджет 2025");
    expect(hits.map((d) => d.slug).sort()).toEqual([
      "otchet-q1-2025",
      "otchet-q2-2025",
      "otchet-q3-2025",
    ]);
  });

  it("matches word order freely and plural query forms", () => {
    expect(search("отсъствие заявление")).toHaveLength(2);
    // 4 quarterly reports + the 2023/2024 budget („Бюджет и отчети“)
    expect(search("отчети 2024").length).toBe(5);
  });

  it("requires every word to match", () => {
    expect(search("заявление бюджет")).toHaveLength(0);
  });

  it("„ДОД“ (any case) finds every document in that category", () => {
    const dod = all
      .filter((doc) => doc.category === "dopalnitelni-obrazovatelni-deynosti")
      .map((doc) => doc.slug)
      .sort();
    expect(dod.length).toBeGreaterThan(0);
    for (const query of ["ДОД", "дод", "Дод"]) {
      const hits = search(query).map((doc) => doc.slug);
      expect(hits).toEqual(expect.arrayContaining(dod));
      expect(
        hits.every((slug) => dod.includes(slug) || /dod/.test(slug))
      ).toBe(true);
    }
  });

  it("matches the category label and partial words", () => {
    expect(search("обществен съвет").length).toBeGreaterThanOrEqual(1);
    expect(search("правил").length).toBeGreaterThanOrEqual(2);
  });
});
