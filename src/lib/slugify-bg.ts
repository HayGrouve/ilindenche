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

const ISO_DATE_PREFIX_RE = /^(\d{4}-\d{2}-\d{2})/;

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
 * Falls back to today's UTC ISO date when `dateIso` is missing or invalid.
 */
export function slugifyDatedBg(
  dateIso: string | undefined,
  title: string
): string {
  const datePart = extractIsoDate(dateIso);
  const titleSlug = slugifyBg(title);
  return titleSlug ? `${datePart}-${titleSlug}` : datePart;
}

function extractIsoDate(dateIso: string | undefined): string {
  if (dateIso) {
    const trimmed = dateIso.trim();
    const directMatch = ISO_DATE_PREFIX_RE.exec(trimmed);
    if (directMatch) {
      return directMatch[1];
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  return new Date().toISOString().slice(0, 10);
}
