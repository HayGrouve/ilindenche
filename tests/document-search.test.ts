import { describe, expect, it } from "vitest";
import {
  buildLibraryHref,
  documentMatchesQuery,
  parseSearchQuery,
  stemBg,
  tokenizeBg,
} from "@/components/documents/document-search";
import type { DocumentCategory, DocumentRecord } from "@/lib/types";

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

/** A small fixed library, so the search rules do not depend on live content. */
function doc(
  slug: string,
  title: string,
  category: DocumentCategory,
  extra: Partial<DocumentRecord> = {}
): DocumentRecord {
  return {
    slug,
    title,
    category,
    publishedDate: "2025-01-01",
    archived: false,
    file: `/documents/${slug}.pdf`,
    ...extra,
  } as DocumentRecord;
}

const FIXTURE_LIBRARY: DocumentRecord[] = [
  doc("zayavlenie-otsastvie-yasla", "Заявление за отсъствие – Ясла и I група", "blanki"),
  doc("zayavlenie-otsastvie-ii-iv", "Заявление за отсъствие – II–IV група", "blanki"),
  doc("zayavlenie-priem", "Заявление за прием", "blanki"),
  doc("otchet-q1-2025", "Отчет за касовото изпълнение на бюджета – I тримесечие 2025", "byudzhet-i-otcheti"),
  doc("otchet-q2-2025", "Отчет за касовото изпълнение на бюджета – II тримесечие 2025", "byudzhet-i-otcheti"),
  doc("otchet-q4-2024", "Отчет за касовото изпълнение на бюджета – IV тримесечие 2024", "byudzhet-i-otcheti", { archived: true }),
  doc("byudzhet-2024", "Бюджет 2024", "byudzhet-i-otcheti", { schoolYear: "2023/2024" }),
  doc("pravilnik", "Правилник за дейността", "administrativni"),
  doc("pravila-za-priem", "Правила за прием", "administrativni"),
  doc("savet-sastav", "Състав на Обществения съвет", "obshtestven-savet", {
    file: undefined,
    description: "Актуален състав.",
  }),
  doc("dod-angliyski", "Английски език", "dopalnitelni-obrazovatelni-deynosti"),
];

describe("Document search rules (fixture library)", () => {
  const search = (query: string) =>
    FIXTURE_LIBRARY.filter((d) =>
      documentMatchesQuery(d, parseSearchQuery(query))
    )
      .map((d) => d.slug)
      .sort();

  it("„заявление отсъствие“ finds both absence forms, in any word order", () => {
    const expected = ["zayavlenie-otsastvie-ii-iv", "zayavlenie-otsastvie-yasla"];
    expect(search("заявление отсъствие")).toEqual(expected);
    expect(search("отсъствие заявление")).toEqual(expected);
    expect(search("заявления отсъствия")).toEqual(expected);
  });

  it("„бюджет 2025“ finds the 2025 reports only", () => {
    expect(search("бюджет 2025")).toEqual(["otchet-q1-2025", "otchet-q2-2025"]);
  });

  it("matches plural query forms and the school year", () => {
    expect(search("отчети 2024")).toEqual(["byudzhet-2024", "otchet-q4-2024"]);
  });

  it("requires every word to match", () => {
    expect(search("заявление бюджет")).toEqual([]);
  });

  it("finds a category by its short name „ДОД“ in any case", () => {
    for (const query of ["ДОД", "дод", "Дод"]) {
      expect(search(query)).toEqual(["dod-angliyski"]);
    }
  });

  it("matches the category label, descriptions and partial words", () => {
    expect(search("обществен съвет")).toEqual(["savet-sastav"]);
    expect(search("правил")).toEqual(["pravila-za-priem", "pravilnik"]);
  });

  describe("typed with Latin letters", () => {
    it.each([
      ["otchet", "отчет"],
      ["Byudzhet", "бюджет"],
      ["pravilnik", "правилник"],
      ["zayavlenie", "заявление"],
      ["otsastvie zayavlenie", "отсъствие заявление"],
      ["obshtestven savet", "обществен съвет"],
      ["yasla", "ясла"],
      ["DOD", "ДОД"],
      ["byudzhet i otcheti", "бюджет и отчети"],
    ])("„%s“ finds the same as „%s“", (latin, cyrillic) => {
      expect(search(cyrillic)).not.toEqual([]);
      expect(search(latin)).toEqual(search(cyrillic));
    });

    it.each([
      ["otcheti", "отчет"],
      ["otchetat", "отчет"],
      ["byudzheta", "бюджет"],
      ["pravilnika", "правилник"],
      ["pravilnikat", "правилник"],
      ["pravilata", "правила"],
      ["grupata", "група"],
      ["zayavleniyata", "заявление"],
      ["zayavlenia", "заявление"],
      ["deynostite", "дейност"],
    ])("the inflected „%s“ finds the same as „%s“", (latin, cyrillic) => {
      expect(search(cyrillic)).not.toEqual([]);
      expect(search(latin)).toEqual(search(cyrillic));
    });

    it("mixes with years and Cyrillic words", () => {
      const reports2025 = ["otchet-q1-2025", "otchet-q2-2025"];
      expect(search("otchet 2025")).toEqual(reports2025);
      expect(search("2025 отчет byudzhet")).toEqual(reports2025);
      expect(search("otchet 2031")).toEqual([]);
    });

    it("matches partial words from the start only", () => {
      expect(search("prav")).toEqual(["pravila-za-priem", "pravilnik"]);
      expect(search("chet")).toEqual([]);
    });

    it("finds nothing for unknown words", () => {
      for (const query of ["xyzzy", "budget", "otchetnik", "otchet xyzzy"]) {
        expect(search(query)).toEqual([]);
      }
    });

    it("still finds Latin words and Roman numerals in titles", () => {
      const portal = doc("portal", "Портал kg.example.bg", "blanki");
      expect(documentMatchesQuery(portal, parseSearchQuery("example"))).toBe(
        true
      );
      expect(search("отчет IV")).toEqual(["otchet-q4-2024"]);
      // „I“ is not the „и“ of „Бюджет и отчети“.
      expect(search("бюджет I")).not.toContain("byudzhet-2024");
      expect(search("I")).not.toContain("byudzhet-2024");
    });
  });
});
