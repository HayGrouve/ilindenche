import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  DAY_KEYS,
  type AgeUnit,
  type AllergenKey,
  type BreakfastEntry,
  type BreakfastOverride,
  type DayKey,
  type MealEntry,
  type MealOverride,
  type WeeklyMenu,
  type WeeklyMenuDay,
} from "./types";

export { ALLERGEN_KEYS, ALLERGEN_LABELS, type AllergenKey };

export type ParseWordMenuResult =
  | { ok: true; days: WeeklyMenuDay[] }
  | { ok: false; errors: string[] };

export interface ResolvedMealSlot {
  text: string;
  allergens: AllergenKey[];
  isNurseryDiff: boolean;
}

export interface ResolvedBreakfastSlot extends ResolvedMealSlot {
  snack10?: string;
}

export interface ResolvedWeeklyMenuDay {
  dayKey: DayKey;
  dayLabel: string;
  shortLabel: string;
  date: string;
  breakfast: ResolvedBreakfastSlot;
  lunchFirst: ResolvedMealSlot;
  lunchSecond: ResolvedMealSlot;
  lunchThird: ResolvedMealSlot;
  afternoonSnack: ResolvedMealSlot;
  hasNurseryDiff: boolean;
}

export interface ResolvedWeeklyMenu {
  slug: string;
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  unit: AgeUnit;
  breadNote: string;
  pdfUrl?: string;
  hasStructuredMeals: boolean;
  days: ResolvedWeeklyMenuDay[];
}

const CANONICAL_DAYS: ReadonlyArray<{
  dayKey: DayKey;
  dayLabel: string;
  shortLabel: string;
  patterns: readonly RegExp[];
}> = [
  {
    dayKey: "mon",
    dayLabel: "Понеделник",
    shortLabel: "Пон",
    patterns: [/^пон/i, /^mon/i],
  },
  {
    dayKey: "tue",
    dayLabel: "Вторник",
    shortLabel: "Вт",
    patterns: [/^вт/i, /^tue/i],
  },
  {
    dayKey: "wed",
    dayLabel: "Сряда",
    shortLabel: "Ср",
    patterns: [/^ср/i, /^wed/i],
  },
  {
    dayKey: "thu",
    dayLabel: "Четвъртък",
    shortLabel: "Чт",
    patterns: [/^чт/i, /^чет/i, /^thu/i],
  },
  {
    dayKey: "fri",
    dayLabel: "Петък",
    shortLabel: "Пт",
    patterns: [/^пт/i, /^пет/i, /^fri/i],
  },
];

const ALLERGEN_MATCHERS: ReadonlyArray<{
  key: AllergenKey;
  pattern: RegExp;
}> = [
  { key: "gluten", pattern: /глутен|gluten|пшениц|ръж|ечемик|овес/i },
  {
    key: "dairy",
    pattern:
      /мл\.?\s*продукт|млечн|мляко|сирене|кашкавал|извара|масло|айрян|лактоз|dairy|milk/i,
  },
  { key: "egg", pattern: /яйц|яйч|egg/i },
  { key: "fish", pattern: /риб|fish/i },
  {
    key: "honey",
    pattern: /(?:^|[^\p{L}])мед(?:$|[^\p{L}])|пчелен\s+мед|honey/iu,
  },
  { key: "nuts", pattern: /ядк|орех|бадем|лешник|фъстъ|сусам|nut/i },
];

const ALLERGEN_SLASH_RE = /\/([^/\n]+)\//g;
const SNACK_10_RE = /(?:[;,]\s*|\s+)10\s*(?:ч\.?|:00|\.00)\s*/i;

/**
 * Extracts structured allergen keys from inline `/глутен, мл. продукти, яйце/`
 * annotations and returns the cleaned Bulgarian dish text.
 */
export function extractAllergens(raw: string): {
  cleanText: string;
  allergens: AllergenKey[];
} {
  const found = new Set<AllergenKey>();

  const cleanText = raw
    .replace(ALLERGEN_SLASH_RE, (fullMatch, inner: string) => {
      const matchedInBlock = matchAllergensInPhrase(inner);
      if (matchedInBlock.length === 0) {
        // Keep non-allergen slashes (e.g. dates or "и/или") intact
        return fullMatch;
      }
      for (const key of matchedInBlock) {
        found.add(key);
      }
      return " ";
    })
    .replace(/\s+/g, " ")
    .replace(/\s+([,;:.])/g, "$1")
    .trim();

  const allergens = ALLERGEN_KEYS.filter((key) => found.has(key));
  return { cleanText, allergens };
}

function matchAllergensInPhrase(phrase: string): AllergenKey[] {
  const tokens = phrase
    .split(/[,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const matched: AllergenKey[] = [];
  for (const token of tokens) {
    for (const { key, pattern } of ALLERGEN_MATCHERS) {
      if (pattern.test(token)) {
        matched.push(key);
      }
    }
  }
  return matched;
}

/**
 * Splits a breakfast cell containing a `10ч.` / `10 ч.` morning snack
 * into main breakfast text and `snack10`.
 */
export function splitBreakfastSnack(cleanBreakfast: string): {
  text: string;
  snack10?: string;
} {
  const match = SNACK_10_RE.exec(cleanBreakfast);
  if (!match || match.index === undefined) {
    return { text: cleanBreakfast.trim() };
  }

  const mainText = cleanBreakfast
    .slice(0, match.index)
    .replace(/[;,\s]+$/, "")
    .trim();
  const snackText = cleanBreakfast
    .slice(match.index + match[0].length)
    .replace(/^[;,\s]+/, "")
    .trim();

  return snackText ? { text: mainText, snack10: snackText } : { text: mainText };
}

/**
 * Parses a pasted TSV table (from Microsoft Word / Excel / Google Docs).
 * Supports RFC-style quoted cells with embedded line breaks.
 */
function parseTsvRows(input: string): string[][] {
  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"' && currentCell.length === 0) {
      inQuotes = true;
    } else if (ch === "\t") {
      currentRow.push(currentCell.replace(/\s+/g, " ").trim());
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell.replace(/\s+/g, " ").trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell.replace(/\s+/g, " ").trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function isHeaderRow(row: string[]): boolean {
  const first = (row[0] ?? "").toLowerCase();
  const second = (row[1] ?? "").toLowerCase();
  return (
    /^ден(?:$|[^\p{L}])/iu.test(first) ||
    first.includes("ден от седмицата") ||
    second.includes("закуска")
  );
}

function parseDayCell(
  cell: string,
  index: number
): {
  dayKey: DayKey;
  dayLabel: string;
  shortLabel: string;
  date: string;
} {
  const fallback = CANONICAL_DAYS[index] ?? CANONICAL_DAYS[0];
  const trimmed = cell.trim();

  const matchedDay =
    CANONICAL_DAYS.find((d) => d.patterns.some((p) => p.test(trimmed))) ??
    fallback;

  const dateMatch = /(\d{1,2}\.\d{1,2}(?:\.\d{2,4})?)/.exec(trimmed);
  const date = dateMatch ? dateMatch[1] : matchedDay.shortLabel;

  return {
    dayKey: matchedDay.dayKey,
    dayLabel: matchedDay.dayLabel,
    shortLabel: matchedDay.shortLabel,
    date,
  };
}

function parseMealCell(rawCell: string): MealEntry {
  const { cleanText, allergens } = extractAllergens(rawCell);
  return { text: cleanText, allergens };
}

function parseBreakfastCell(rawCell: string): BreakfastEntry {
  const { cleanText, allergens } = extractAllergens(rawCell);
  const { text, snack10 } = splitBreakfastSnack(cleanText);
  return snack10 ? { text, snack10, allergens } : { text, allergens };
}

/**
 * Parses a pasted 5×6 Word weekly menu table (Mon–Fri × Day + Закуска +
 * Обяд I + Обяд II + Обяд III + Сл. закуска) into structured `WeeklyMenuDay[]`.
 *
 * Returns clear Bulgarian validation errors when row/column counts are invalid.
 */
export function parseWordMenuTable(tsv: string): ParseWordMenuResult {
  const allRows = parseTsvRows(tsv);
  if (allRows.length === 0) {
    return {
      ok: false,
      errors: [
        "Поставеният текст е празен. Копирайте 5-дневната таблица от Word.",
      ],
    };
  }

  const dataRows = isHeaderRow(allRows[0]) ? allRows.slice(1) : allRows;
  const errors: string[] = [];

  if (dataRows.length !== 5) {
    errors.push(
      `Открити са ${dataRows.length} реда вместо 5 работни дни (Понеделник – Петък).`
    );
  }

  dataRows.forEach((row, idx) => {
    if (row.length !== 6) {
      errors.push(`Ред ${idx + 1}: ${row.length} клетки вместо 6`);
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const days: WeeklyMenuDay[] = dataRows.map((row, idx) => {
    const dayMeta = parseDayCell(row[0], idx);
    return {
      ...dayMeta,
      breakfast: parseBreakfastCell(row[1]),
      lunchFirst: parseMealCell(row[2]),
      lunchSecond: parseMealCell(row[3]),
      lunchThird: parseMealCell(row[4]),
      afternoonSnack: parseMealCell(row[5]),
    };
  });

  return { ok: true, days };
}

/**
 * Computes `nurseryOverride` diffs between a base Kindergarten day list and a
 * parsed Nursery day list, so editors can also paste the Nursery table directly.
 */
export function buildNurseryOverridesFromDays(
  kindergartenDays: WeeklyMenuDay[],
  nurseryDays: WeeklyMenuDay[]
): WeeklyMenuDay[] {
  return kindergartenDays.map((kgDay, idx) => {
    const nuDay = nurseryDays[idx];
    if (!nuDay) return kgDay;

    const override: NonNullable<WeeklyMenuDay["nurseryOverride"]> = {};

    const breakfastChanged =
      nuDay.breakfast.text !== kgDay.breakfast.text ||
      (nuDay.breakfast.snack10 ?? "") !== (kgDay.breakfast.snack10 ?? "") ||
      !sameAllergens(nuDay.breakfast.allergens, kgDay.breakfast.allergens);

    if (breakfastChanged) {
      override.breakfast = {
        text:
          nuDay.breakfast.text !== kgDay.breakfast.text
            ? nuDay.breakfast.text
            : undefined,
        snack10:
          (nuDay.breakfast.snack10 ?? "") !== (kgDay.breakfast.snack10 ?? "")
            ? nuDay.breakfast.snack10
            : undefined,
        allergens: nuDay.breakfast.allergens,
      };
    }

    const mealKeys = [
      "lunchFirst",
      "lunchSecond",
      "lunchThird",
      "afternoonSnack",
    ] as const;

    for (const key of mealKeys) {
      if (
        nuDay[key].text !== kgDay[key].text ||
        !sameAllergens(nuDay[key].allergens, kgDay[key].allergens)
      ) {
        override[key] = {
          text: nuDay[key].text,
          allergens: nuDay[key].allergens,
        };
      }
    }

    const hasOverride = Object.keys(override).length > 0;
    return hasOverride
      ? { ...kgDay, nurseryOverride: override }
      : { ...kgDay, nurseryOverride: undefined };
  });
}

function sameAllergens(a: readonly AllergenKey[], b: readonly AllergenKey[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, idx) => item === b[idx]);
}

function hasMealOverride(override: MealOverride | undefined): boolean {
  if (!override) return false;
  return Boolean(
    (override.text && override.text.trim().length > 0) ||
      (override.allergens && override.allergens.length > 0)
  );
}

function hasBreakfastOverride(override: BreakfastOverride | undefined): boolean {
  if (!override) return false;
  return Boolean(
    hasMealOverride(override) ||
      (override.snack10 && override.snack10.trim().length > 0)
  );
}

function resolveMealSlot(
  base: MealEntry,
  override: MealOverride | undefined,
  unit: AgeUnit
): ResolvedMealSlot {
  if (unit !== "nursery" || !hasMealOverride(override)) {
    return {
      text: base.text,
      allergens: base.allergens,
      isNurseryDiff: false,
    };
  }

  return {
    text: override?.text?.trim() ? override.text.trim() : base.text,
    allergens: override?.allergens ?? base.allergens,
    isNurseryDiff: true,
  };
}

function resolveBreakfastSlot(
  base: BreakfastEntry,
  override: BreakfastOverride | undefined,
  unit: AgeUnit
): ResolvedBreakfastSlot {
  if (unit !== "nursery" || !hasBreakfastOverride(override)) {
    return {
      text: base.text,
      ...(base.snack10 ? { snack10: base.snack10 } : {}),
      allergens: base.allergens,
      isNurseryDiff: false,
    };
  }

  const snack10 = override?.snack10?.trim()
    ? override.snack10.trim()
    : base.snack10;

  return {
    text: override?.text?.trim() ? override.text.trim() : base.text,
    ...(snack10 ? { snack10 } : {}),
    allergens: override?.allergens ?? base.allergens,
    isNurseryDiff: true,
  };
}

/**
 * Resolves a `WeeklyMenu` for a specific `AgeUnit` (`kindergarten` or `nursery`).
 *
 * For `nursery` (**Ясла**), each meal inherits from `Детска градина` unless
 * explicitly overridden in `day.nurseryOverride`, in which case `isNurseryDiff`
 * is marked `true`. Selects the matching unit `breadNote` and optional PDF URL.
 */
export function resolveMenuForUnit(
  menu: WeeklyMenu,
  unit: AgeUnit
): ResolvedWeeklyMenu {
  const days: ResolvedWeeklyMenuDay[] = menu.days.map((day) => {
    const ov = day.nurseryOverride;
    const breakfast = resolveBreakfastSlot(day.breakfast, ov?.breakfast, unit);
    const lunchFirst = resolveMealSlot(day.lunchFirst, ov?.lunchFirst, unit);
    const lunchSecond = resolveMealSlot(day.lunchSecond, ov?.lunchSecond, unit);
    const lunchThird = resolveMealSlot(day.lunchThird, ov?.lunchThird, unit);
    const afternoonSnack = resolveMealSlot(
      day.afternoonSnack,
      ov?.afternoonSnack,
      unit
    );

    const hasNurseryDiff =
      breakfast.isNurseryDiff ||
      lunchFirst.isNurseryDiff ||
      lunchSecond.isNurseryDiff ||
      lunchThird.isNurseryDiff ||
      afternoonSnack.isNurseryDiff;

    return {
      dayKey: day.dayKey,
      dayLabel: day.dayLabel,
      shortLabel: day.shortLabel,
      date: day.date,
      breakfast,
      lunchFirst,
      lunchSecond,
      lunchThird,
      afternoonSnack,
      hasNurseryDiff,
    };
  });

  return {
    slug: menu.slug,
    weekStart: menu.weekStart,
    weekEnd: menu.weekEnd,
    weekLabel: menu.weekLabel,
    unit,
    breadNote:
      unit === "nursery" ? menu.breadNoteNursery : menu.breadNoteKindergarten,
    pdfUrl: unit === "nursery" ? menu.pdfNursery : menu.pdfKindergarten,
    hasStructuredMeals: days.length > 0,
    days,
  };
}

/**
 * Helper to keep DAY_KEYS referenced and exported if needed by callers.
 */
export { DAY_KEYS };
