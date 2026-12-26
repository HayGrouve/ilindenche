import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  DAY_KEYS,
  type AgeUnit,
  type AllergenKey,
  type DayKey,
} from "@/lib/domain";
import type {
  ResolvedMealSlot,
  ResolvedWeeklyMenuDay,
} from "@/lib/menu-parser";
import type { WeeklyMenu } from "@/lib/types";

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
function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
function getDayAllSlots(day: ResolvedWeeklyMenuDay): ResolvedMealSlot[] {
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
  // A closed day (`closedNote`) serves no meals, so nothing can match.
  if (selected.length === 0 || day.closedNote) {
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
      day.closedNote
        ? total
        : total +
          getDayAllSlots(day).filter((slot) => slot.isNurseryDiff).length,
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

// ---------------------------------------------------------------------------
// Звено deep links (`?zveno=yasla|gradina`) and the per-device remembered choice
// ---------------------------------------------------------------------------

const MENU_PATH = "/sedmichno-menyu";
export const ZVENO_PARAM = "zveno";
const ZVENO_BY_UNIT: Readonly<Record<AgeUnit, string>> = {
  nursery: "yasla",
  kindergarten: "gradina",
};
const MENU_UNIT_STORAGE_KEY = "ilindenche:menu-zveno";

/** Maps a `?zveno=` value (`yasla` / `gradina`) to an `AgeUnit`, or `null`. */
export function unitFromZvenoParam(
  value: string | null | undefined
): AgeUnit | null {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "yasla") return "nursery";
  if (normalized === "gradina") return "kindergarten";
  return null;
}

/** The `?zveno=` value for an `AgeUnit`. */
export function zvenoParamForUnit(unit: AgeUnit): string {
  return ZVENO_BY_UNIT[unit];
}

/** Link to the Седмично меню page, opened on the given Звено. */
export function menuHref(unit?: AgeUnit | null): string {
  return unit ? `${MENU_PATH}?${ZVENO_PARAM}=${ZVENO_BY_UNIT[unit]}` : MENU_PATH;
}

/** Last Звено chosen on this device (localStorage), or `null`. Browser only. */
export function readStoredMenuUnit(): AgeUnit | null {
  try {
    const stored = window.localStorage.getItem(MENU_UNIT_STORAGE_KEY);
    return stored === "nursery" || stored === "kindergarten" ? stored : null;
  } catch {
    return null;
  }
}

/** Remembers the chosen Звено on this device. Browser only; never throws. */
export function storeMenuUnit(unit: AgeUnit): void {
  try {
    window.localStorage.setItem(MENU_UNIT_STORAGE_KEY, unit);
  } catch {
    // Storage blocked or full: the choice simply is not remembered.
  }
}
