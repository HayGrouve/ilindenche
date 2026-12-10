import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  DAY_KEYS,
  type AgeUnit,
  type AllergenKey,
  type DayKey,
  type WeeklyMenu,
} from "@/lib/types";
import type {
  ResolvedMealSlot,
  ResolvedWeeklyMenuDay,
} from "@/lib/menu-parser";

export interface AgeUnitOption {
  value: AgeUnit;
  label: string;
  ageRange: string;
}

export const AGE_UNIT_OPTIONS: readonly AgeUnitOption[] = [
  {
    value: "kindergarten",
    label: "Детска градина",
    ageRange: "3–7 г.",
  },
  {
    value: "nursery",
    label: "Ясла",
    ageRange: "1–3 г.",
  },
] as const;

export const DAY_PILL_SHORT_LABELS: Readonly<Record<DayKey, string>> = {
  mon: "Пон",
  tue: "Вт",
  wed: "Ср",
  thu: "Чет",
  fri: "Пет",
};

/** Quiet allergen tag, a small pill like the filter chips it answers to;
    turns solid marigold when picked in the filter. */
export const ALLERGEN_TAG_CLASS =
  "inline-flex items-center rounded-pill border-2 px-2.5 py-0.5 type-fine transition-colors";
export const ALLERGEN_TAG_IDLE_CLASS =
  "border-transparent bg-mint-strong font-medium text-foreground";
/** A picked allergen: marigold plus a 2px ink edge and bold text, so the
    match does not depend on colour. */
export const ALLERGEN_TAG_HIT_CLASS =
  "border-foreground bg-brand-accent font-bold text-foreground";
/** Plain-text marker for a dish that differs in Ясла. */
export const NURSERY_DIFF_CLASS = "type-meta font-semibold text-brand";

export interface MenuPdfLink {
  unit: AgeUnit;
  label: string;
  ageRange: string;
  url: string;
  downloadName: string;
}

/**
 * Returns today's calendar date (`YYYY-MM-DD`) in Europe/Sofia time so SSR
 * and client hydration always agree on the kindergarten's local day.
 */
export function getSofiaDateIso(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Parses a `YYYY-MM-DD` string into a local-noon Date to avoid UTC/DST shifts.
 */
export function parseLocalIsoDate(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return new Date();
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/**
 * Formats a Date into `YYYY-MM-DD` using its local calendar fields.
 */
export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Resolves a JS Date to a Monday–Friday weekday index (0–4).
 * Saturday (6) and Sunday (0) fall back to Monday (0).
 */
export function getActiveWeekdayIndex(date: Date = new Date()): number {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
  if (jsDay >= 1 && jsDay <= 5) {
    return jsDay - 1;
  }
  return 0;
}

/**
 * Returns the canonical `DayKey` (`mon`–`fri`) for a weekday, or `null` on weekends.
 */
export function getTodayDayKey(date: Date = new Date()): DayKey | null {
  const jsDay = date.getDay();
  if (jsDay >= 1 && jsDay <= 5) {
    return DAY_KEYS[jsDay - 1];
  }
  return null;
}

/**
 * Checks whether `date` falls within the inclusive `[weekStart, weekEnd]` range.
 */
export function isDateWithinMenuWeek(
  menu: Pick<WeeklyMenu, "weekStart" | "weekEnd">,
  date: Date = new Date()
): boolean {
  const iso = toLocalIsoDate(date);
  return iso >= menu.weekStart && iso <= menu.weekEnd;
}

/**
 * Selects the initial active day index for the mobile day-card view:
 * defaults to today's weekday (Mon–Fri) or Monday on weekends.
 */
export function resolveInitialDayIndex(
  days: readonly Pick<ResolvedWeeklyMenuDay, "dayKey">[],
  date: Date = new Date()
): number {
  if (days.length === 0) {
    return 0;
  }
  const targetDayKey = DAY_KEYS[getActiveWeekdayIndex(date)];
  const matchedIndex = days.findIndex((day) => day.dayKey === targetDayKey);
  return matchedIndex >= 0 ? matchedIndex : 0;
}

/**
 * Returns the index of today's row inside `menu.days` if today is a weekday
 * within `[weekStart, weekEnd]`; otherwise returns `-1`.
 */
export function getTodayIndexInMenu(
  menu: Pick<WeeklyMenu, "weekStart" | "weekEnd"> & {
    days: readonly Pick<ResolvedWeeklyMenuDay, "dayKey">[];
  },
  date: Date = new Date()
): number {
  if (menu.days.length === 0) {
    return -1;
  }
  const todayKey = getTodayDayKey(date);
  if (!todayKey || !isDateWithinMenuWeek(menu, date)) {
    return -1;
  }
  return menu.days.findIndex((day) => day.dayKey === todayKey);
}

/**
 * Detects whether a `WeeklyMenu` has no structured days and should render
 * the 30-second PDF fallback cards instead.
 */
export function isPdfOnlyMenu(menu: Pick<WeeklyMenu, "days">): boolean {
  return menu.days.length === 0;
}

/**
 * Returns true if the menu has at least one PDF attachment.
 */
export function hasAnyPdf(
  menu: Pick<WeeklyMenu, "pdfKindergarten" | "pdfNursery">
): boolean {
  return Boolean(menu.pdfKindergarten?.trim() || menu.pdfNursery?.trim());
}

/**
 * Returns available PDF download descriptors for Kindergarten and/or Nursery.
 */
export function getPdfLinksForMenu(
  menu: Pick<
    WeeklyMenu,
    "slug" | "pdfKindergarten" | "pdfNursery" | "weekLabel" | "weekStart" | "weekEnd"
  >
): MenuPdfLink[] {
  const links: MenuPdfLink[] = [];
  if (menu.pdfKindergarten?.trim()) {
    links.push({
      unit: "kindergarten",
      label: "Детска градина",
      ageRange: "3–7 г.",
      url: menu.pdfKindergarten.trim(),
      downloadName: `sedmichno-menyu-${menu.slug}-detska-gradina.pdf`,
    });
  }
  if (menu.pdfNursery?.trim()) {
    links.push({
      unit: "nursery",
      label: "Ясла",
      ageRange: "1–3 г.",
      url: menu.pdfNursery.trim(),
      downloadName: `sedmichno-menyu-${menu.slug}-yasla.pdf`,
    });
  }
  return links;
}

/**
 * Returns the intersection of a meal's allergens and the active filter selection
 * in canonical `ALLERGEN_KEYS` order.
 */
export function getMatchingAllergens(
  allergens: readonly AllergenKey[],
  selected: readonly AllergenKey[]
): AllergenKey[] {
  if (selected.length === 0 || allergens.length === 0) {
    return [];
  }
  const selectedSet = new Set(selected);
  return ALLERGEN_KEYS.filter(
    (key) => selectedSet.has(key) && allergens.includes(key)
  );
}

/**
 * Checks whether a meal contains at least one of the selected allergens.
 */
export function mealHasSelectedAllergen(
  allergens: readonly AllergenKey[],
  selected: readonly AllergenKey[]
): boolean {
  return getMatchingAllergens(allergens, selected).length > 0;
}

/**
 * Returns all 5 meal slots of a resolved day in chronological order.
 */
export function getDayAllSlots(day: ResolvedWeeklyMenuDay): ResolvedMealSlot[] {
  return [
    day.breakfast,
    day.lunchFirst,
    day.lunchSecond,
    day.lunchThird,
    day.afternoonSnack,
  ];
}

/**
 * Counts how many of the 5 meal slots in a day match the selected allergens.
 */
export function countMatchingMealsInDay(
  day: ResolvedWeeklyMenuDay,
  selected: readonly AllergenKey[]
): number {
  if (selected.length === 0) {
    return 0;
  }
  return getDayAllSlots(day).filter((slot) =>
    mealHasSelectedAllergen(slot.allergens, selected)
  ).length;
}

/**
 * Counts total meal slots across the week that match the selected allergens.
 */
export function countMatchingMealsInMenu(
  days: readonly ResolvedWeeklyMenuDay[],
  selected: readonly AllergenKey[]
): number {
  if (selected.length === 0) {
    return 0;
  }
  return days.reduce(
    (total, day) => total + countMatchingMealsInDay(day, selected),
    0
  );
}

/**
 * Counts how many individual meal slots differ in Ясла across the week.
 */
export function countNurseryDiffMeals(
  days: readonly ResolvedWeeklyMenuDay[]
): number {
  return days.reduce(
    (total, day) =>
      total + getDayAllSlots(day).filter((slot) => slot.isNurseryDiff).length,
    0
  );
}

/**
 * Checks whether the bread note differs between Детска градина and Ясла.
 */
export function hasBreadNoteDiff(
  menu: Pick<WeeklyMenu, "breadNoteKindergarten" | "breadNoteNursery">
): boolean {
  const kg = menu.breadNoteKindergarten.trim();
  const nu = menu.breadNoteNursery.trim();
  return Boolean(kg && nu && kg !== nu);
}

/**
 * Builds the Bulgarian accessible status summary for selected allergens.
 */
export function formatAllergenHighlightSummary(
  selected: readonly AllergenKey[],
  matchCount?: number
): string {
  if (selected.length === 0) {
    return "";
  }
  const canonicalSelected = ALLERGEN_KEYS.filter((key) =>
    selected.includes(key)
  );
  const labelList = canonicalSelected
    .map((key) => ALLERGEN_LABELS[key])
    .join(", ");

  const base = `Маркирани ястия, съдържащи: ${labelList}`;
  if (typeof matchCount !== "number") {
    return base;
  }
  if (matchCount === 0) {
    return `${base} — няма съвпадения за тази седмица.`;
  }
  if (matchCount === 1) {
    return `${base} (1 ястие за седмицата).`;
  }
  return `${base} (${matchCount} ястия за седмицата).`;
}

/**
 * Formats an ISO `YYYY-MM-DD` date string into Bulgarian `DD.MM.YYYY`.
 */
export function formatIsoDateBg(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  return `${match[3]}.${match[2]}.${match[1]}`;
}

/**
 * Formats a `WeeklyMenu` week range for display in headings and the past-weeks archive.
 * Preserves an explicit `weekLabel` when present; otherwise builds `DD.MM – DD.MM.YYYY`.
 */
export function formatWeekArchiveLabel(
  menu: Pick<WeeklyMenu, "weekStart" | "weekEnd" | "weekLabel">
): string {
  const explicit = menu.weekLabel.trim();
  if (explicit) {
    return explicit;
  }

  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(menu.weekStart.trim());
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(menu.weekEnd.trim());
  if (!startMatch || !endMatch) {
    return `${menu.weekStart} – ${menu.weekEnd}`;
  }

  const [, startYear, startMonth, startDay] = startMatch;
  const [, endYear, endMonth, endDay] = endMatch;

  if (startYear === endYear) {
    return `${startDay}.${startMonth} – ${endDay}.${endMonth}.${endYear}`;
  }
  return `${startDay}.${startMonth}.${startYear} – ${endDay}.${endMonth}.${endYear}`;
}
