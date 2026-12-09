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

interface ParsedDateParts {
  year: number;
  month: number;
  day: number;
}

function parseIsoDateParts(dateStr: string): ParsedDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Formats an ISO YYYY-MM-DD date into tabular Bulgarian numeric format:
 * e.g. "2026-11-02" -> "02.11.2026 г."
 */
export function formatBgDateNumeric(dateStr: string): string {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }

  const dd = String(parts.day).padStart(2, "0");
  const mm = String(parts.month).padStart(2, "0");
  return `${dd}.${mm}.${parts.year} г.`;
}

/**
 * Formats an ISO YYYY-MM-DD date into warm Bulgarian editorial format:
 * e.g. "2026-11-02" -> "2 ноември 2026 г."
 */
export function formatBgDateLong(dateStr: string): string {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) {
    return dateStr;
  }

  const monthName = BG_MONTHS_LONG[parts.month - 1];
  return `${parts.day} ${monthName} ${parts.year} г.`;
}

/**
 * Extracts the four-digit year from an ISO YYYY-MM-DD date string.
 */
export function getDateYear(dateStr: string): string | null {
  const parts = parseIsoDateParts(dateStr);
  return parts ? String(parts.year) : null;
}

/**
 * Formats a photo count with proper Bulgarian singular/plural grammar.
 */
export function formatPhotoCountBg(count: number): string {
  if (count === 0) {
    return "Няма снимки";
  }
  if (count === 1) {
    return "1 снимка";
  }
  return `${count} снимки`;
}

/**
 * Formats a document count with proper Bulgarian count form (бройна форма).
 */
export function formatDocumentCountBg(count: number): string {
  if (count === 1) {
    return "1 документ";
  }
  return `${count} документа`;
}

/**
 * Formats an event count with proper Bulgarian singular/plural grammar.
 */
export function formatEventCountBg(count: number): string {
  if (count === 1) {
    return "1 събитие";
  }
  return `${count} събития`;
}
