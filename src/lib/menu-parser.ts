import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  DAY_KEYS,
  type AgeUnit,
  type AllergenKey,
  type DayKey,
} from "./domain";
import type {
  BreakfastEntry,
  BreakfastOverride,
  MealEntry,
  MealOverride,
  WeeklyMenu,
  WeeklyMenuDay,
} from "./types";

export { ALLERGEN_KEYS, ALLERGEN_LABELS, type AllergenKey };

export type ParseWordMenuResult =
  | { ok: true; days: WeeklyMenuDay[]; warnings: string[] }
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
  /** Set when the kindergarten is closed that day; shown instead of the meals. */
  closedNote?: string;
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

export const CANONICAL_DAY_META: Readonly<
  Record<DayKey, { dayLabel: string; shortLabel: string }>
> = {
  mon: { dayLabel: "Понеделник", shortLabel: "Пон" },
  tue: { dayLabel: "Вторник", shortLabel: "Вт" },
  wed: { dayLabel: "Сряда", shortLabel: "Ср" },
  thu: { dayLabel: "Четвъртък", shortLabel: "Чт" },
  fri: { dayLabel: "Петък", shortLabel: "Пт" },
};

const CANONICAL_DAYS: ReadonlyArray<{
  dayKey: DayKey;
  dayLabel: string;
  shortLabel: string;
  patterns: readonly RegExp[];
}> = [
  {
    dayKey: "mon",
    ...CANONICAL_DAY_META.mon,
    patterns: [/^пон/i, /^mon/i],
  },
  {
    dayKey: "tue",
    ...CANONICAL_DAY_META.tue,
    patterns: [/^вт/i, /^tue/i],
  },
  {
    dayKey: "wed",
    ...CANONICAL_DAY_META.wed,
    patterns: [/^ср/i, /^wed/i],
  },
  {
    dayKey: "thu",
    ...CANONICAL_DAY_META.thu,
    patterns: [/^чт/i, /^чет/i, /^thu/i],
  },
  {
    dayKey: "fri",
    ...CANONICAL_DAY_META.fri,
    patterns: [/^пт/i, /^пет/i, /^fri/i],
  },
];

const ALLERGEN_MATCHERS: ReadonlyArray<{
  key: AllergenKey;
  pattern: RegExp;
}> = [
  {
    key: "gluten",
    pattern: /глутен|gluten|зърнен|пшениц|пшеничн|(?:^|[^\p{L}])ръж|ечемик|овес|лимец|спелта/iu,
  },
  {
    key: "dairy",
    pattern:
      /мл\.?\s*прод|мле[чк]|мляко|сирене|кашкавал|извара|масло|айрян|лактоз|dairy|milk/i,
  },
  { key: "egg", pattern: /яйц|яйч|egg/i },
  { key: "fish", pattern: /риб|fish/i },
  {
    key: "honey",
    pattern: /(?:^|[^\p{L}])мед(?:$|[^\p{L}])|пчелен\s+мед|honey/iu,
  },
  {
    key: "nuts",
    pattern: /ядк|орех|бадем|лешник|кашу|шамфъстъ|(?:^|[^a-z])nut/i,
  },
  { key: "peanuts", pattern: /(?<!шам)фъстъ|peanut/i },
  { key: "soy", pattern: /(?:^|[^\p{L}])со(?:я|ев|ен)|soy/iu },
  { key: "sesame", pattern: /сусам|тахан|sesame/i },
  { key: "celery", pattern: /целина|керевиз|celery/i },
  { key: "mustard", pattern: /синап|горчиц|mustard/i },
  {
    key: "crustaceans",
    pattern: /ракообразн|скарид|морски\s+дарове|crustacean/i,
  },
  {
    key: "molluscs",
    pattern: /мекотел|(?:^|[^\p{L}])миди|калмар|октопод|морски\s+дарове|mollus[ck]/iu,
  },
  { key: "lupin", pattern: /лупин|lupin/i },
  { key: "sulphites", pattern: /сулфит|серен\s+диоксид|sul(?:ph|f)ite/i },
];

/**
 * Words that would match the wrong allergen: plant „мляко“ / „масло“ is not
 * dairy, and „овесени ядки“ are oats, not nuts.
 */
const PLANT_MILK_RE =
  /((?:соев|фъстъчен|бадемов|кокосов|овесен|оризов|сусамов|слънчогледов|растителн)\p{L}*)\s+(?:мляко|масло)/giu;
const OAT_FLAKES_RE = /(овесен\p{L}*)\s+ядк\p{L}*/giu;

/** „без мляко“, „без кисело мляко“, „безглутенов“: named as not contained. */
const WITHOUT_RE =
  /(?<!\p{L})без(?:(?:\s+(?:добавен|кисел|прясн|крав|заквасен|топен)\p{L}*)*\s+\p{L}+|\p{L}+)/giu;

/**
 * Everyday words that name an allergen in a dish („сметана“, „меденки“), on
 * top of `ALLERGEN_MATCHERS`. They only lead to a warning: in the list between
 * the slashes they are still reported as not recognized, never marked.
 */
const DISH_NAME_MATCHERS: ReadonlyArray<{
  key: AllergenKey;
  pattern: RegExp;
}> = [
  {
    key: "gluten",
    pattern: /пълнозърн(?!\p{L}*\s+ориз)|булгур|кускус/iu,
  },
  {
    key: "dairy",
    pattern:
      /сметан|йогурт|сирен|извара|масълц|(?<!\p{L})маслен|моцарел|пармезан|рикот|маскарпоне|котидж|айран|кефир|бешамел|чийзкейк|(?<!\p{L})фета(?!\p{L})/iu,
  },
  { key: "egg", pattern: /омлет|майонез/iu },
  {
    key: "fish",
    pattern:
      /сьомг|скумри|пъстърв|паламуд|ципур|(?<!\p{L})(?:треска|хек|тон|цаца)(?!\p{L})/iu,
  },
  { key: "honey", pattern: /(?<!\p{L})мед(?:ен|ов|ец|а(?!\p{L}))/iu },
];

/** Plant versions of dairy in a dish name: „соев йогурт“, „кокосова сметана“. */
const PLANT_DAIRY_RE =
  /((?<!\p{L})(?:соев|фъстъчен|бадемов|кокосов|овесен|оризов|сусамов|слънчогледов|растителн|веган)\p{L}*)\s+(?:(?:кисел|прясн|заквасен)\p{L}*\s+)?(?:мляко|мас(?:ло|лен|ълц)|сметан|йогурт|сирен|кашкавал|извар|моцарел|кефир|айр[ая]н)\p{L}*/giu;

/** Words that only look like an allergen: mushrooms („гриби“), cocoa butter. */
const LOOKALIKE_RE = /(?<!\p{L})гриб\p{L}*|какаово\s+масло/giu;

/** Connecting words in an allergen list that name nothing themselves. */
const ALLERGEN_FILLER_RE = /^(?:техни|производни|продукти)(?:$|[^\p{L}])/iu;

/** A cell the kitchen filled with a dash instead of a dish. */
const DASH_ONLY_RE = /^[-–—]+$/;

/** A dish made only of these words has no allergens to mark. */
const PLAIN_FRUIT_RE =
  /^(?:плод(?:ове)?|био|пресни|пресен|сезон(?:ен|ни)|и|или|ябълк[аи]|банани?|мандарин[аи]?|портокали?|круш[аи]|праскова|праскови|кайси[яи]|слив[аи]|грозде|диня|пъпеш|ягод[аи]|череш[аи]|киви|нектарин[аи]?|ананас|лимон|райска)$/iu;

const SNACK_10_RE = /(?:[;,]\s*|\s+)10\s*(?:ч\.?|:00|\.00)\s*/i;

/**
 * Extracts structured allergen keys from inline `/глутен, мл. продукти, яйце/`
 * annotations and returns the cleaned Bulgarian dish text. `unrecognized`
 * lists what stood between the slashes (or after an unclosed one) but names no
 * allergen we know, so the editor can be told instead of losing it silently.
 *
 * The kitchen also writes ingredients between slashes and sometimes forgets a
 * slash, so a block that reads like a dish is left in the text, and with an odd
 * number of slashes its closing slash may open the real allergen list.
 */
export function extractAllergens(raw: string): {
  cleanText: string;
  allergens: AllergenKey[];
  unrecognized: string[];
} {
  const found = new Set<AllergenKey>();
  const unrecognized: string[] = [];

  const segments = raw.split("/");
  const last = segments.length - 1;
  const slashesArePaired = last % 2 === 0;
  let text = segments[0];
  let i = 1;

  while (i <= last) {
    const segment = segments[i];
    const block = matchAllergensInPhrase(segment);
    const readsLikeDish =
      /^\s*или\s/i.test(segment) ||
      block.unrecognized.some((token) => token.split(/\s+/).length > 3);
    // „и/или“, „1/2“: the slash belongs to the word before it
    const opensInsideWord = /[\p{L}\d]$/u.test(segments[i - 1]);

    if (i < last && block.matched.length > 0 && !readsLikeDish) {
      block.matched.forEach((key) => found.add(key));
      unrecognized.push(...block.unrecognized);
      text += ` ${segments[i + 1]}`;
      i += 2;
      continue;
    }

    if (!readsLikeDish && !opensInsideWord) {
      if (i < last) {
        unrecognized.push(
          ...block.unrecognized.filter((token) => /\p{L}/u.test(token))
        );
      } else if (!slashesArePaired && block.matched.length > 0) {
        unrecognized.push(`/${segment.trim()}`);
      }
    }

    text += `/${segment}`;
    i += 1;
    if (slashesArePaired && i <= last) {
      text += `/${segments[i]}`;
      i += 1;
    }
  }

  const cleanText = text
    .replace(/\s+/g, " ")
    .replace(/\s+([,;:.])/g, "$1")
    .trim();

  const allergens = ALLERGEN_KEYS.filter((key) => found.has(key));
  return { cleanText, allergens, unrecognized };
}

function matchAllergenWords(text: string): AllergenKey[] {
  const comparable = text
    .replace(PLANT_MILK_RE, "$1")
    .replace(OAT_FLAKES_RE, "$1");
  return ALLERGEN_MATCHERS.filter(({ pattern }) =>
    pattern.test(comparable)
  ).map(({ key }) => key);
}

/** Allergens the name of a dish mentions; used for warnings only. */
function findAllergensInDishName(dish: string): AllergenKey[] {
  const comparable = dish
    .replace(WITHOUT_RE, " ")
    .replace(PLANT_DAIRY_RE, "$1")
    .replace(LOOKALIKE_RE, " ");
  const named = new Set(matchAllergenWords(comparable));
  for (const { key, pattern } of DISH_NAME_MATCHERS) {
    if (pattern.test(comparable)) named.add(key);
  }
  return ALLERGEN_KEYS.filter((key) => named.has(key));
}

function matchAllergensInPhrase(phrase: string): {
  matched: AllergenKey[];
  unrecognized: string[];
} {
  const tokens = phrase
    .split(/[,;+]+|\s+и\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const matched: AllergenKey[] = [];
  const unrecognized: string[] = [];
  for (const token of tokens) {
    const keys = matchAllergenWords(token);

    if (keys.length > 0) {
      matched.push(...keys);
    } else if (!ALLERGEN_FILLER_RE.test(token)) {
      unrecognized.push(token);
    }
  }
  return { matched, unrecognized };
}

function isPlainFruit(text: string): boolean {
  const words = text.match(/\p{L}+/gu) ?? [];
  return words.every((word) => PLAIN_FRUIT_RE.test(word));
}

/**
 * Bulgarian warnings for one pasted cell; `place` is „Понеделник, Закуска“.
 * An allergen the dish names but the kitchen did not mark is only reported:
 * the kitchen decides what a dish contains.
 */
function getAllergenWarnings(
  rawCell: string,
  place: string,
  unit: AgeUnit
): string[] {
  const { cleanText, allergens, unrecognized } = extractAllergens(rawCell);
  if (!cleanText) {
    return unit === "nursery"
      ? [
          `${place}: клетката за Ясла е празна. За Ясла ще се покаже ястието от Детска градина с неговите алергени.`,
        ]
      : [];
  }
  if (unit === "nursery" && DASH_ONLY_RE.test(cleanText)) {
    return [
      `${place}: в клетката за Ясла има само тире. За Ясла ще се покаже „${cleanText}“ без алергени. Ако ястието е същото като за Детска градина, оставете клетката празна.`,
    ];
  }

  const warnings = unrecognized.map(
    (word) =>
      `${place}: не разпознахме „${word}“ като алерген. Проверете правописа и наклонените черти.`
  );
  const unmarked = findAllergensInDishName(cleanText)
    .filter((key) => !allergens.includes(key))
    .map((key) => ALLERGEN_LABELS[key]);

  if (
    allergens.length === 0 &&
    unrecognized.length === 0 &&
    !isPlainFruit(cleanText)
  ) {
    warnings.push(
      `${place}: няма отбелязани алергени за „${cleanText}“.${
        unmarked.length > 0 ? ` Споменават се: ${unmarked.join(", ")}.` : ""
      }`
    );
  } else if (unmarked.length > 0) {
    warnings.push(
      unmarked.length === 1
        ? `${place}: в „${cleanText}“ се споменава алерген, който не е отбелязан: ${unmarked[0]}.`
        : `${place}: в „${cleanText}“ се споменават алергени, които не са отбелязани: ${unmarked.join(", ")}.`
    );
  }
  return warnings;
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
  // Trim whole lines only: the tabs ending the last row are its empty cells
  // (a short holiday week leaves Thursday and Friday blank).
  const normalized = input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/^\s*\n/, "")
    .replace(/\n\s*$/, "");
  if (!normalized.trim()) {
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

/** Meal columns of the pasted table, in order after the day column. */
const PASTED_MEAL_LABELS = [
  "Закуска",
  "Обяд I",
  "Обяд II",
  "Обяд III",
  "Следобедна закуска",
] as const;

/**
 * Parses a pasted 5×6 Word weekly menu table (Mon–Fri × Day + Закуска +
 * Обяд I + Обяд II + Обяд III + Сл. закуска) into structured `WeeklyMenuDay[]`.
 *
 * Returns clear Bulgarian validation errors when row/column counts are invalid.
 * `warnings` never block the paste: they name dishes whose allergens the editor
 * should check (unknown words, none marked at all, or one that the dish names
 * but the kitchen did not mark) and, for `nursery`, empty cells.
 */
export function parseWordMenuTable(
  tsv: string,
  unit: AgeUnit = "kindergarten"
): ParseWordMenuResult {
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

  const warnings = dataRows.flatMap((row, rowIdx) =>
    PASTED_MEAL_LABELS.flatMap((mealLabel, mealIdx) =>
      getAllergenWarnings(
        row[mealIdx + 1],
        `${days[rowIdx].dayLabel}, ${mealLabel}`,
        unit
      )
    )
  );

  return { ok: true, days, warnings };
}

/**
 * Keeps any „Неучебен ден“ note (`closedNote`) the editor already set, matched
 * by `dayKey`, when a freshly pasted Word table replaces the days.
 */
export function carryOverClosedNotes(
  existingDays: ReadonlyArray<
    { dayKey?: string | null; closedNote?: string | null } | null | undefined
  >,
  pastedDays: readonly WeeklyMenuDay[]
): WeeklyMenuDay[] {
  const notes = new Map<string, string>();
  for (const day of existingDays) {
    const note = day?.closedNote?.trim();
    if (day?.dayKey && note) notes.set(day.dayKey, note);
  }
  return pastedDays.map((day) => {
    const note = notes.get(day.dayKey);
    return note && !day.closedNote ? { ...day, closedNote: note } : day;
  });
}

type NurseryOverrideLike = Partial<
  Record<
    keyof NonNullable<WeeklyMenuDay["nurseryOverride"]>,
    {
      text?: string | null;
      snack10?: string | null;
      allergens?: readonly AllergenKey[] | null;
      clearAllergens?: boolean | null;
      clearSnack10?: boolean | null;
    } | null
  >
>;

/**
 * Labels of the days that hold a difference for Ясла. A new Детска градина
 * table replaces the days together with those differences, so the editor has
 * to be told to paste the Ясла table again. Empty objects that the form leaves
 * behind do not count.
 */
export function getNurseryDifferenceDays(
  days: ReadonlyArray<
    | { dayKey?: string | null; nurseryOverride?: NurseryOverrideLike | null }
    | null
    | undefined
  >
): string[] {
  return days.flatMap((day, idx) => {
    const hasDifference = Object.values(day?.nurseryOverride ?? {}).some(
      (meal) =>
        Boolean(
          meal &&
            (meal.text?.trim() ||
              meal.snack10?.trim() ||
              Array.isArray(meal.allergens) ||
              meal.clearAllergens ||
              meal.clearSnack10)
        )
    );
    if (!hasDifference) return [];
    const meta =
      CANONICAL_DAYS.find(({ dayKey }) => dayKey === day?.dayKey) ??
      CANONICAL_DAYS[idx];
    return meta ? [meta.dayLabel] : [];
  });
}

type PartialMealLike = {
  text?: string | null;
  allergens?: readonly AllergenKey[] | null;
};

type PartialBreakfastLike = PartialMealLike & {
  snack10?: string | null;
};

type PartialWeeklyMenuDay = Omit<
  Partial<WeeklyMenuDay>,
  "breakfast" | "lunchFirst" | "lunchSecond" | "lunchThird" | "afternoonSnack"
> & {
  breakfast?: PartialBreakfastLike | null;
  lunchFirst?: PartialMealLike | null;
  lunchSecond?: PartialMealLike | null;
  lunchThird?: PartialMealLike | null;
  afternoonSnack?: PartialMealLike | null;
};

function normalizeAllergens(
  allergens: readonly AllergenKey[] | null | undefined
): AllergenKey[] {
  return Array.isArray(allergens) ? [...allergens] : [];
}

function normalizeMealEntry(entry: PartialMealLike | null | undefined): MealEntry {
  return {
    text: typeof entry?.text === "string" ? entry.text : "",
    allergens: normalizeAllergens(entry?.allergens),
  };
}

function normalizeBreakfastEntry(
  entry: PartialBreakfastLike | null | undefined
): BreakfastEntry {
  const snack10 =
    typeof entry?.snack10 === "string" && entry.snack10.trim().length > 0
      ? entry.snack10.trim()
      : undefined;
  return {
    text: typeof entry?.text === "string" ? entry.text : "",
    ...(snack10 ? { snack10 } : {}),
    allergens: normalizeAllergens(entry?.allergens),
  };
}

/**
 * Computes `nurseryOverride` diffs between a base Kindergarten day list and a
 * parsed Nursery day list, so editors can also paste the Nursery table directly.
 *
 * Resilient to partially-filled or empty live TinaCMS form objects (`undefined`
 * meal slots or `allergens`), and preserves explicit allergen/snack10 clearing.
 * A Nursery cell without a dish is not a difference: the Kindergarten dish stays
 * together with its allergens.
 */
export function buildNurseryOverridesFromDays(
  kindergartenDays: ReadonlyArray<PartialWeeklyMenuDay | null | undefined>,
  nurseryDays: readonly WeeklyMenuDay[]
): WeeklyMenuDay[] {
  return kindergartenDays.map((rawKgDay, idx) => {
    const nuDay = nurseryDays[idx];
    const fallbackMeta = CANONICAL_DAYS[idx] ?? CANONICAL_DAYS[0];

    const resolvedDayKey =
      rawKgDay?.dayKey ?? nuDay?.dayKey ?? fallbackMeta.dayKey;
    const canonicalMeta = CANONICAL_DAY_META[resolvedDayKey] ?? fallbackMeta;

    const kgDay: WeeklyMenuDay = {
      dayKey: resolvedDayKey,
      dayLabel: canonicalMeta.dayLabel,
      shortLabel: canonicalMeta.shortLabel,
      date: rawKgDay?.date ?? nuDay?.date ?? canonicalMeta.shortLabel,
      breakfast: normalizeBreakfastEntry(rawKgDay?.breakfast),
      lunchFirst: normalizeMealEntry(rawKgDay?.lunchFirst),
      lunchSecond: normalizeMealEntry(rawKgDay?.lunchSecond),
      lunchThird: normalizeMealEntry(rawKgDay?.lunchThird),
      afternoonSnack: normalizeMealEntry(rawKgDay?.afternoonSnack),
      ...(rawKgDay?.closedNote?.trim()
        ? { closedNote: rawKgDay.closedNote.trim() }
        : {}),
      ...(rawKgDay?.nurseryOverride
        ? { nurseryOverride: rawKgDay.nurseryOverride }
        : {}),
    };

    if (!nuDay) return kgDay;

    const override: NonNullable<WeeklyMenuDay["nurseryOverride"]> = {};

    const kgBreakfastText = kgDay.breakfast.text;
    const nuBreakfastText = nuDay.breakfast?.text ?? "";
    const kgSnack10 = kgDay.breakfast.snack10 ?? "";
    const nuSnack10 = nuDay.breakfast?.snack10 ?? "";
    const kgBreakfastAllergens = normalizeAllergens(kgDay.breakfast.allergens);
    const nuBreakfastAllergens = normalizeAllergens(nuDay.breakfast?.allergens);

    const breakfastTextChanged = nuBreakfastText !== kgBreakfastText;
    const breakfastSnackChanged = nuSnack10 !== kgSnack10;
    const breakfastAllergensChanged = !sameAllergens(
      nuBreakfastAllergens,
      kgBreakfastAllergens
    );

    if (
      nuBreakfastText.trim() &&
      (breakfastTextChanged ||
        breakfastSnackChanged ||
        breakfastAllergensChanged)
    ) {
      const clearsAllergens =
        breakfastAllergensChanged &&
        kgBreakfastAllergens.length > 0 &&
        nuBreakfastAllergens.length === 0;
      const clearsSnack10 =
        breakfastSnackChanged && kgSnack10.length > 0 && nuSnack10.length === 0;

      override.breakfast = {
        text: breakfastTextChanged ? nuBreakfastText : undefined,
        snack10:
          breakfastSnackChanged && !clearsSnack10
            ? nuDay.breakfast.snack10
            : undefined,
        allergens: nuBreakfastAllergens,
        ...(clearsAllergens ? { clearAllergens: true } : {}),
        ...(clearsSnack10 ? { clearSnack10: true } : {}),
      };
    }

    const mealKeys = [
      "lunchFirst",
      "lunchSecond",
      "lunchThird",
      "afternoonSnack",
    ] as const;

    for (const key of mealKeys) {
      const kgMeal = kgDay[key];
      const nuMeal = normalizeMealEntry(nuDay[key]);
      if (!nuMeal.text.trim()) continue;
      const textChanged = nuMeal.text !== kgMeal.text;
      const allergensChanged = !sameAllergens(
        nuMeal.allergens,
        kgMeal.allergens
      );

      if (textChanged || allergensChanged) {
        const clearsAllergens =
          allergensChanged &&
          kgMeal.allergens.length > 0 &&
          nuMeal.allergens.length === 0;
        override[key] = {
          text: nuMeal.text,
          allergens: nuMeal.allergens,
          ...(clearsAllergens ? { clearAllergens: true } : {}),
        };
      }
    }

    const hasOverride = Object.keys(override).length > 0;
    return hasOverride
      ? { ...kgDay, nurseryOverride: override }
      : { ...kgDay, nurseryOverride: undefined };
  });
}

function sameAllergens(
  a: readonly AllergenKey[] | null | undefined,
  b: readonly AllergenKey[] | null | undefined
): boolean {
  const listA = Array.isArray(a) ? a : [];
  const listB = Array.isArray(b) ? b : [];
  if (listA.length !== listB.length) return false;
  return listA.every((item, idx) => item === listB[idx]);
}

function hasMealOverride(
  base: MealEntry | undefined,
  override: MealOverride | undefined
): boolean {
  if (!override) return false;
  if (override.text && override.text.trim().length > 0) return true;
  if (override.clearAllergens) return true;
  if (Array.isArray(override.allergens)) {
    const baseAllergens = normalizeAllergens(base?.allergens);
    if (override.allergens.length > 0) return true;
    // Explicit empty array clears non-empty Kindergarten allergens
    if (baseAllergens.length > 0) return true;
  }
  return false;
}

function hasBreakfastOverride(
  base: BreakfastEntry | undefined,
  override: BreakfastOverride | undefined
): boolean {
  if (!override) return false;
  return Boolean(
    hasMealOverride(base, override) ||
      (override.snack10 && override.snack10.trim().length > 0) ||
      (override.clearSnack10 && Boolean(base?.snack10))
  );
}

function resolveMealSlot(
  base: MealEntry,
  override: MealOverride | undefined,
  unit: AgeUnit
): ResolvedMealSlot {
  const baseText = base?.text ?? "";
  const baseAllergens = normalizeAllergens(base?.allergens);

  if (unit !== "nursery" || !hasMealOverride(base, override)) {
    return {
      text: baseText,
      allergens: baseAllergens,
      isNurseryDiff: false,
    };
  }

  const allergens = override?.clearAllergens
    ? []
    : Array.isArray(override?.allergens)
      ? [...override.allergens]
      : baseAllergens;

  return {
    text: override?.text?.trim() ? override.text.trim() : baseText,
    allergens,
    isNurseryDiff: true,
  };
}

function resolveBreakfastSlot(
  base: BreakfastEntry,
  override: BreakfastOverride | undefined,
  unit: AgeUnit
): ResolvedBreakfastSlot {
  const baseText = base?.text ?? "";
  const baseAllergens = normalizeAllergens(base?.allergens);
  const baseSnack10 = base?.snack10;

  if (unit !== "nursery" || !hasBreakfastOverride(base, override)) {
    return {
      text: baseText,
      ...(baseSnack10 ? { snack10: baseSnack10 } : {}),
      allergens: baseAllergens,
      isNurseryDiff: false,
    };
  }

  const snack10 = override?.clearSnack10
    ? undefined
    : override?.snack10?.trim()
      ? override.snack10.trim()
      : baseSnack10;

  const allergens = override?.clearAllergens
    ? []
    : Array.isArray(override?.allergens)
      ? [...override.allergens]
      : baseAllergens;

  return {
    text: override?.text?.trim() ? override.text.trim() : baseText,
    ...(snack10 ? { snack10 } : {}),
    allergens,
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

    const closedNote = day.closedNote?.trim() || undefined;
    const hasNurseryDiff =
      !closedNote &&
      (breakfast.isNurseryDiff ||
        lunchFirst.isNurseryDiff ||
        lunchSecond.isNurseryDiff ||
        lunchThird.isNurseryDiff ||
        afternoonSnack.isNurseryDiff);

    const canonicalMeta = CANONICAL_DAY_META[day.dayKey];

    return {
      dayKey: day.dayKey,
      dayLabel: day.dayLabel?.trim() || canonicalMeta.dayLabel,
      shortLabel: day.shortLabel?.trim() || canonicalMeta.shortLabel,
      date: day.date,
      breakfast,
      lunchFirst,
      lunchSecond,
      lunchThird,
      afternoonSnack,
      hasNurseryDiff,
      ...(closedNote ? { closedNote } : {}),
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
