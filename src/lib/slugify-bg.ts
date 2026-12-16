import { getSofiaDateIso, toSofiaCalendarDate } from "./sofia-date";

/**
 * Official Bulgarian Cyrillic → Latin transliteration (Закон за транслитерацията)
 * for deterministic, ASCII-safe URL and TinaCMS filenames.
 */
const BG_TO_LATIN_MAP: Readonly<Record<string, string>> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sht",
  ъ: "a",
  ь: "y",
  ю: "yu",
  я: "ya",
};

/**
 * Transliterates Bulgarian Cyrillic text into a lowercase, ASCII hyphenated slug.
 * Strips Bulgarian/smart quotes, punctuation, and leading/trailing hyphens.
 */
export function slugifyBg(input: string): string {
  if (!input) {
    return "";
  }

  let transliterated = "";
  for (const ch of input.toLowerCase()) {
    transliterated += BG_TO_LATIN_MAP[ch] ?? ch;
  }

  return transliterated
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[„“”"«»'’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Builds a dated slug (`YYYY-MM-DD-latin-slug`) suitable for EventPost filenames.
 * A CMS date-picker instant counts as its day in Sofia. Falls back to today
 * when `dateIso` is missing or invalid.
 */
export function slugifyDatedBg(
  dateIso: string | undefined,
  title: string
): string {
  const datePart = toSofiaCalendarDate(dateIso) ?? getSofiaDateIso();
  const titleSlug = slugifyBg(title);
  return titleSlug ? `${datePart}-${titleSlug}` : datePart;
}
