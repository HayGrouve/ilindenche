/**
 * Calendar dates in the kindergarten's time zone (Europe/Sofia). The one
 * place that turns an instant into a Sofia `YYYY-MM-DD`; used at build time
 * (server fallback, CMS dates) and in the browser (`useSofiaToday`).
 * No zod, no Node APIs: safe to import from client components.
 */

const SOFIA_DATE_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Sofia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The Sofia calendar date (`YYYY-MM-DD`) of an instant; today by default. */
export function getSofiaDateIso(date: Date = new Date()): string {
  const parts = SOFIA_DATE_FORMAT.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * Calendar date (`YYYY-MM-DD`) of a CMS date value, in Sofia time. The CMS
 * date picker stores an instant (`2026-12-23T22:00:00.000Z` is 24 December in
 * Sofia); a date without a time zone is kept as written. Empty values and text
 * that does not start with `YYYY-MM-DD` give undefined: `09.12.2026` would be
 * read as 12 September.
 */
export function toSofiaCalendarDate(
  value: string | Date | null | undefined
): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return undefined;
    if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+)?$/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
  }
  const instant = value instanceof Date ? value : new Date(value.trim());
  if (Number.isNaN(instant.getTime())) return undefined;
  return getSofiaDateIso(instant);
}
