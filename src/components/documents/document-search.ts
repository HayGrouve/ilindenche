import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/lib/domain";
import { slugifyBg } from "@/lib/slugify-bg";
import type { DocumentRecord } from "@/lib/types";

type ArticleEnding = readonly [ending: string, after: string | null];

/**
 * Light Bulgarian stemming in two steps, so „отчети“, „отчетът“, „отчета“
 * and „отчет“ (or „групата“, „групи“ and „група“) share one stem:
 * 1. drop a definite article (-ът/-ят, -та after а/я, -те after и, -то
 *    after a vowel);
 * 2. drop one plural or vowel ending (-ия, -ие, -ове, -а, -я, -и, -о, -е).
 * A stem always keeps at least 3 letters.
 */
const ARTICLE_ENDINGS: readonly ArticleEnding[] = [
  ["ът", null],
  ["ят", null],
  ["та", "ая"],
  ["те", "и"],
  ["то", "аеиоуя"],
];

const INFLECTION_ENDINGS = [
  "ове",
  "ия",
  "ие",
  "а",
  "я",
  "и",
  "о",
  "е",
] as const;

/**
 * The same endings in the official transliteration, for words typed with
 * Latin letters: „otcheti“, „pravilnikat“. Longer endings come first, as
 * -ят (-yat) also ends in -at. A final -ия may be written -iya or, as the
 * law has it, -ia („strategia“).
 */
const LATIN_ARTICLE_ENDINGS: readonly ArticleEnding[] = [
  ["yat", null],
  ["at", null],
  ["ta", "a"],
  ["te", "i"],
  ["to", "aeiou"],
];

const LATIN_INFLECTION_ENDINGS = [
  "ove",
  "iya",
  "ia",
  "ie",
  "ya",
  "a",
  "i",
  "o",
  "e",
] as const;

const MIN_STEM_LENGTH = 3;

const LATIN_LETTER = /[a-z]/;

/** „I“, „IV“: group and quarter numbers, written in Latin in the titles. */
const ROMAN_NUMERAL = /^[ivx]+$/;

/** Lowercases Bulgarian text and splits it into words (letters/digits). */
export function tokenizeBg(text: string): string[] {
  return text
    .toLocaleLowerCase("bg")
    .replace(/ѝ/g, "и")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Reduces a lowercase Bulgarian word to a light stem (see above). */
export function stemBg(word: string): string {
  if (/^\p{N}+$/u.test(word)) {
    return word;
  }
  return stripEndings(word, ARTICLE_ENDINGS, INFLECTION_ENDINGS);
}

/** Transliterates a lowercase word with Latin letters and stems it. */
function stemLatin(word: string): string {
  if (ROMAN_NUMERAL.test(word)) {
    return word;
  }
  return stripEndings(
    slugifyBg(word),
    LATIN_ARTICLE_ENDINGS,
    LATIN_INFLECTION_ENDINGS
  );
}

function stripEndings(
  word: string,
  articleEndings: readonly ArticleEnding[],
  inflectionEndings: readonly string[]
): string {
  let stem = word;
  for (const [ending, after] of articleEndings) {
    const rest = stem.length - ending.length;
    if (
      stem.endsWith(ending) &&
      rest >= MIN_STEM_LENGTH &&
      (after === null || after.includes(stem[rest - 1]))
    ) {
      stem = stem.slice(0, rest);
      break;
    }
  }

  for (const ending of inflectionEndings) {
    if (
      stem.endsWith(ending) &&
      stem.length - ending.length >= MIN_STEM_LENGTH
    ) {
      return stem.slice(0, -ending.length);
    }
  }
  return stem;
}

/** Stemmed, de-duplicated query terms; empty when the query is blank. */
export function parseSearchQuery(query: string): string[] {
  return [
    ...new Set(
      tokenizeBg(query).map((word) =>
        LATIN_LETTER.test(word) ? stemLatin(word) : stemBg(word)
      )
    ),
  ];
}

/**
 * Short names parents type for a category that its label does not contain,
 * e.g. „ДОД“ for Допълнителни образователни дейности.
 */
const CATEGORY_SEARCH_ALIASES: Partial<Record<DocumentCategory, string>> = {
  "dopalnitelni-obrazovatelni-deynosti": "ДОД",
};

function documentStems(doc: DocumentRecord): string[] {
  return tokenizeBg(
    [
      doc.title,
      doc.description ?? "",
      doc.schoolYear ?? "",
      DOCUMENT_CATEGORY_LABELS[doc.category],
      CATEGORY_SEARCH_ALIASES[doc.category] ?? "",
    ].join(" ")
  ).map(stemBg);
}

/**
 * True when every query term matches the start of some word in the
 * Document's title, description, school year or category label (or its
 * short name, such as „ДОД“), so
 * „заявление отсъствие“ and „бюджет 2025“ match regardless of word order.
 * A term with Latin letters is compared with the transliterated words, so
 * „otchet“ finds „Отчет“. A Roman numeral counts as a word only next to
 * another Latin term: the „i“ in „byudzhet i otcheti“, not in „бюджет I“.
 */
export function documentMatchesQuery(
  doc: DocumentRecord,
  terms: readonly string[]
): boolean {
  if (terms.length === 0) {
    return true;
  }
  const stems = documentStems(doc);
  const latinTyped = terms.some(
    (term) => LATIN_LETTER.test(term) && !ROMAN_NUMERAL.test(term)
  );
  const latinStems = latinTyped ? stems.map(slugifyBg) : [];
  return terms.every((term) =>
    (latinTyped && LATIN_LETTER.test(term) ? latinStems : stems).some((stem) =>
      stem.startsWith(term)
    )
  );
}

/** URL search params shared by every Document library link (`q`, `archive`). */
export function buildLibraryHref(
  path: string,
  state: { query: string; showArchived: boolean }
): string {
  const params = new URLSearchParams();
  const query = state.query.trim();
  if (query) {
    params.set("q", query);
  }
  if (state.showArchived) {
    params.set("archive", "1");
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function categoryPath(category: DocumentCategory | null): string {
  return category ? `/dokumenti/${category}` : "/dokumenti";
}
