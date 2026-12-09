import type { DayKey } from "@/lib/types";

const BG_MONTHS_LONG = [
  "януари",
  "февруари",
  "март",
  "април",
  "май",
  "юни",
  "юли",
  "август",
  "септември",
  "октомври",
  "ноември",
  "декември",
] as const;

/**
 * Formats an ISO date string (`YYYY-MM-DD`) into Bulgarian short date format (`09.12.2026 г.`).
 * Pure string parsing avoids timezone off-by-one shifts between SSR and client.
 */
export function formatBgShortDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const [, year, month, day] = match;
  return `${day}.${month}.${year} г.`;
}

/**
 * Formats an ISO date string (`YYYY-MM-DD`) into Bulgarian long date format (`2 ноември 2026 г.`).
 */
export function formatBgLongDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = BG_MONTHS_LONG[monthIdx];
  if (!monthName || Number.isNaN(day)) {
    return isoDate;
  }
  return `${day} ${monthName} ${year} г.`;
}

/**
 * Splits an ISO date (`YYYY-MM-DD`) into display parts for a typographic date
 * block: day number, Bulgarian month name and year. Returns null when the
 * string is not a valid ISO date.
 */
export function getBgDateParts(
  isoDate: string
): { day: number; monthName: string; year: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    return null;
  }
  const day = Number(match[3]);
  const monthName = BG_MONTHS_LONG[Number(match[2]) - 1];
  if (!monthName || Number.isNaN(day)) {
    return null;
  }
  return { day, monthName, year: match[1] };
}

/**
 * Converts a display Bulgarian phone string (`+359 2 822 14 75`) into a valid `tel:` href.
 */
export function toTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

/**
 * Returns today's ISO date (`YYYY-MM-DD`) and weekday key (`mon`–`fri` or `null` on weekends)
 * in Sofia local time (`Europe/Sofia`).
 */
export function getSofiaTodayInfo(now: Date = new Date()): {
  isoDate: string;
  dayKey: DayKey | null;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const isoDate = `${year}-${month}-${day}`;

  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Sofia",
    weekday: "short",
  })
    .format(now)
    .toLowerCase();

  const weekdayMap: Record<string, DayKey | undefined> = {
    mon: "mon",
    tue: "tue",
    wed: "wed",
    thu: "thu",
    fri: "fri",
  };

  return {
    isoDate,
    dayKey: weekdayMap[weekday] ?? null,
  };
}

/**
 * Keeps „№“ glued to its neighbours («ДГ № 52») with non-breaking spaces so a
 * heading never wraps between the abbreviation, the sign and the number.
 */
export function keepNumeroTogether(text: string): string {
  return text.replace(/ (?=№)|(?<=№) /g, "\u00A0");
}
