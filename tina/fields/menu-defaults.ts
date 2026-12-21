import { CANONICAL_DAY_META } from "../../src/lib/menu-parser";
import { toSofiaCalendarDate } from "../../src/lib/sofia-date";
import { getMenuMondayIso } from "../../src/lib/menu-week";
import type { DayKey } from "../../src/lib/types";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatWeekLabel(start: Date, end: Date): string {
  return `${pad2(start.getDate())}.${pad2(start.getMonth() + 1)} – ${pad2(end.getDate())}.${pad2(end.getMonth() + 1)}.${end.getFullYear()}`;
}

function makeValidLocalDate(
  year: number,
  month: number,
  day: number
): Date | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1900 ||
    year > 2200 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/** Reads „14.12“, „7.12“ or „14.12.2026“. */
export function parseDayMonthString(
  raw: string | undefined
): { day: number; month: number; year?: number } | null {
  if (typeof raw !== "string") {
    return null;
  }

  const trimmed = raw.trim();
  const match = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{2}|\d{4}))?\.?$/.exec(trimmed);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const rawYear = match[3];
  const year =
    rawYear === undefined
      ? undefined
      : rawYear.length === 2
        ? 2000 + Number(rawYear)
        : Number(rawYear);

  return year !== undefined ? { day, month, year } : { day, month };
}

function isCanonicalDayKey(value: string | undefined): value is DayKey {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(CANONICAL_DAY_META, value)
  );
}

/** The most weeks ahead a new menu skips over weeks that already have one. */
const MAX_WEEKS_AHEAD = 52;

/**
 * Returns sensible defaults for a new WeeklyMenu document in TinaCMS:
 * Monday–Friday of the first week from the current work week on (the upcoming
 * week on Sat/Sun) that has no menu yet among `savedMenus`. So after this
 * week's menu is in, „Add File“ opens on next week. The bread notes stay
 * empty: they differ from week to week and would be published unchecked.
 */
export function getDefaultWeeklyMenuItem(
  now: Date = new Date(),
  savedMenus: readonly { weekStart: string }[] = []
): {
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
} {
  const safeNow = Number.isNaN(now.getTime()) ? new Date() : now;
  const year = safeNow.getFullYear();
  const month = safeNow.getMonth();
  const day = safeNow.getDate();
  const jsDay = safeNow.getDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat

  // Mon–Fri -> this week's Monday; Sat (+2) and Sun (+1) -> upcoming Monday
  let offsetToMonday = jsDay === 0 ? 1 : jsDay === 6 ? 2 : 1 - jsDay;

  const takenMondays = new Set(
    savedMenus.flatMap((menu) => {
      const weekStart = readSofiaDate(menu.weekStart);
      return weekStart ? [getMenuMondayIso({ weekStart })] : [];
    })
  );
  for (
    let weeks = 0;
    weeks < MAX_WEEKS_AHEAD &&
    takenMondays.has(
      formatLocalIsoDate(new Date(year, month, day + offsetToMonday, 12))
    );
    weeks += 1
  ) {
    offsetToMonday += 7;
  }

  const monday = new Date(year, month, day + offsetToMonday, 12, 0, 0, 0);
  const friday = new Date(year, month, day + offsetToMonday + 4, 12, 0, 0, 0);

  return {
    weekStart: formatLocalIsoDate(monday),
    weekEnd: formatLocalIsoDate(friday),
    weekLabel: formatWeekLabel(monday, friday),
  };
}

/**
 * Infers `{ weekStart, weekEnd, weekLabel }` from the first and last day dates
 * parsed out of a pasted Word table (e.g. `"14.12"`..`"18.12"` or `"28.12"`..`"01.01"`).
 * Returns `null` if either date is missing or not a valid calendar date.
 */
export function inferWeekRangeFromDays(
  days: ReadonlyArray<{ date?: string }>,
  referenceDate: Date = new Date()
): { weekStart: string; weekEnd: string; weekLabel: string } | null {
  if (!Array.isArray(days) || days.length === 0) {
    return null;
  }

  const startParsed = parseDayMonthString(days[0]?.date);
  const endParsed = parseDayMonthString(days[days.length - 1]?.date);
  if (!startParsed || !endParsed) {
    return null;
  }

  const safeRef = Number.isNaN(referenceDate.getTime())
    ? new Date()
    : referenceDate;
  const refNoon = new Date(
    safeRef.getFullYear(),
    safeRef.getMonth(),
    safeRef.getDate(),
    12,
    0,
    0,
    0
  );

  const rollsOverYear =
    endParsed.month < startParsed.month ||
    (endParsed.month === startParsed.month && endParsed.day < startParsed.day);

  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (startParsed.year !== undefined && endParsed.year !== undefined) {
    startDate = makeValidLocalDate(
      startParsed.year,
      startParsed.month,
      startParsed.day
    );
    endDate = makeValidLocalDate(
      endParsed.year,
      endParsed.month,
      endParsed.day
    );
  } else if (startParsed.year !== undefined) {
    const inferredEndYear = rollsOverYear
      ? startParsed.year + 1
      : startParsed.year;
    startDate = makeValidLocalDate(
      startParsed.year,
      startParsed.month,
      startParsed.day
    );
    endDate = makeValidLocalDate(
      inferredEndYear,
      endParsed.month,
      endParsed.day
    );
  } else if (endParsed.year !== undefined) {
    const inferredStartYear = rollsOverYear
      ? endParsed.year - 1
      : endParsed.year;
    startDate = makeValidLocalDate(
      inferredStartYear,
      startParsed.month,
      startParsed.day
    );
    endDate = makeValidLocalDate(
      endParsed.year,
      endParsed.month,
      endParsed.day
    );
  } else {
    const refYear = refNoon.getFullYear();
    const candidateStartYears = [refYear - 1, refYear, refYear + 1];

    let bestDiff = Number.POSITIVE_INFINITY;
    for (const candidateStartYear of candidateStartYears) {
      const candidateEndYear = rollsOverYear
        ? candidateStartYear + 1
        : candidateStartYear;
      const candStart = makeValidLocalDate(
        candidateStartYear,
        startParsed.month,
        startParsed.day
      );
      const candEnd = makeValidLocalDate(
        candidateEndYear,
        endParsed.month,
        endParsed.day
      );
      if (!candStart || !candEnd) {
        continue;
      }

      const diff = Math.abs(candStart.getTime() - refNoon.getTime());
      if (diff < bestDiff) {
        bestDiff = diff;
        startDate = candStart;
        endDate = candEnd;
      }
    }
  }

  if (!startDate || !endDate || endDate.getTime() < startDate.getTime()) {
    return null;
  }

  return {
    weekStart: formatLocalIsoDate(startDate),
    weekEnd: formatLocalIsoDate(endDate),
    weekLabel: formatWeekLabel(startDate, endDate),
  };
}

function readSofiaDate(value: unknown): string | undefined {
  return typeof value === "string" || value instanceof Date
    ? toSofiaCalendarDate(value)
    : undefined;
}

/**
 * The week of a menu as it is saved: plain Sofia dates, Friday filled in from
 * Monday, and a period label when there is none. Fields that cannot be read
 * are left as they are.
 */
export function normalizeWeekDates(values: {
  weekStart?: unknown;
  weekEnd?: unknown;
  weekLabel?: unknown;
}): { weekStart?: string; weekEnd?: string; weekLabel?: string } {
  const weekStart = readSofiaDate(values.weekStart);
  let weekEnd = readSofiaDate(values.weekEnd);
  if (weekStart && !weekEnd) {
    const [year, month, day] = weekStart.split("-").map(Number);
    weekEnd = new Date(Date.UTC(year, month - 1, day + 4))
      .toISOString()
      .slice(0, 10);
  }

  let weekLabel =
    typeof values.weekLabel === "string" ? values.weekLabel.trim() : "";
  if (!weekLabel && weekStart && weekEnd) {
    const toLocalNoon = (iso: string) => new Date(`${iso}T12:00:00`);
    weekLabel = formatWeekLabel(toLocalNoon(weekStart), toLocalNoon(weekEnd));
  }

  return {
    ...(weekStart ? { weekStart } : {}),
    ...(weekEnd ? { weekEnd } : {}),
    ...(weekLabel ? { weekLabel } : {}),
  };
}

/**
 * Ensures every menu day with a valid `dayKey` (`mon`–`fri`) has canonical
 * Bulgarian `dayLabel` and `shortLabel`, so hidden label fields in TinaCMS
 * never drift or save empty values.
 */
export function normalizeWeeklyMenuDays<
  T extends { dayKey?: string; dayLabel?: string; shortLabel?: string }
>(days: readonly T[] | undefined): T[] {
  if (!Array.isArray(days)) {
    return [];
  }

  return days.map((day) => {
    if (!day || typeof day !== "object") {
      return day;
    }
    const dayKey = day.dayKey;
    if (!isCanonicalDayKey(dayKey)) {
      return { ...day };
    }
    const meta = CANONICAL_DAY_META[dayKey];
    return {
      ...day,
      dayLabel: meta.dayLabel,
      shortLabel: meta.shortLabel,
    } as T;
  });
}

const DAY_OFFSETS: Readonly<Record<DayKey, number>> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
};

function addDaysToIso(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

function toDayMonth(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${day}.${month}`;
}

/**
 * What follows from a new first day: Friday of that week, the period label
 * and each day's date (from its weekday). Used when the first day changes in
 * the form, e.g. in a copied menu, so she does not have to fix four fields
 * one refusal at a time. A start on Tuesday (holiday Monday) keeps Friday.
 * Returns undefined for a date it cannot read or a weekend start.
 */
export function deriveWeekFromStart<T extends { dayKey?: string; date?: string }>(
  weekStartValue: unknown,
  days: readonly T[] | undefined
): { weekStart: string; weekEnd: string; weekLabel: string; days: T[] } | undefined {
  const weekStart = readSofiaDate(weekStartValue);
  if (!weekStart) return undefined;
  const weekday = new Date(`${weekStart}T12:00:00Z`).getUTCDay(); // 0 = Sun
  if (weekday === 0 || weekday === 6) return undefined;
  const monday = addDaysToIso(weekStart, 1 - weekday);
  const weekEnd = addDaysToIso(monday, 4);
  const toLocalNoon = (iso: string) => new Date(`${iso}T12:00:00`);
  return {
    weekStart,
    weekEnd,
    weekLabel: formatWeekLabel(toLocalNoon(weekStart), toLocalNoon(weekEnd)),
    days: (Array.isArray(days) ? days : []).map((day) => {
      const dayKey: string | undefined = day?.dayKey;
      return isCanonicalDayKey(dayKey)
        ? { ...day, date: toDayMonth(addDaysToIso(monday, DAY_OFFSETS[dayKey])) }
        : day;
    }),
  };
}
