/**
 * Pure helpers for ordering and splitting Събития. Kept free of value imports
 * from `@/lib/types` so client components can use them without bundling zod.
 */

/** How many rows each Събития list on the home page shows. */
export const HOME_EVENTS_LIMIT = 3;

/** What a list row needs to show one Събитие (no body text). */
export interface EventSummary {
  slug: string;
  title: string;
  date: string;
  summary: string;
  coverImage?: string;
  coverAlt: string;
  /** Free-text start time as the editor wrote it, e.g. "17:00". */
  time?: string;
  /** „Сграда 1“ / „Сграда 2“ when the editor picked one. */
  buildingLabel?: string;
}

interface Dated {
  slug: string;
  date: string;
}

function compareDateAsc(a: Dated, b: Dated): number {
  return a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug);
}

function compareDateDesc(a: Dated, b: Dated): number {
  return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
}

/** True when a Събитие dated `dateIso` is today or later (both Sofia dates). */
export function isUpcomingOn(dateIso: string, todayIso: string): boolean {
  return dateIso >= todayIso;
}

/**
 * Splits events around `todayIso` (YYYY-MM-DD, Europe/Sofia): an event dated
 * today or later is upcoming (soonest first), anything earlier is past
 * (newest first).
 */
export function splitEventsByDate<T extends Dated>(
  events: readonly T[],
  todayIso: string
): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const event of events) {
    if (isUpcomingOn(event.date, todayIso)) {
      upcoming.push(event);
    } else {
      past.push(event);
    }
  }
  return {
    upcoming: upcoming.sort(compareDateAsc),
    past: past.sort(compareDateDesc),
  };
}

/**
 * The events a page must hand to the browser so it can split „Предстоящи“ /
 * „Последни“ on any later day: everything dated on or after the build day
 * (it may still be upcoming, or have just become recent) plus the `recentLimit`
 * newest events before it.
 */
export function selectEventsForLiveSplit<T extends Dated>(
  events: readonly T[],
  buildTodayIso: string,
  recentLimit: number
): T[] {
  const { upcoming, past } = splitEventsByDate(events, buildTodayIso);
  return [...upcoming, ...past.slice(0, Math.max(0, recentLimit))];
}

/**
 * Neighbours of an event in date order: `newer` is the next event after it,
 * `older` the one before it.
 */
export function getAdjacentEvents<T extends Dated>(
  events: readonly T[],
  slug: string
): { newer: T | null; older: T | null } {
  const ordered = [...events].sort(compareDateDesc);
  const index = ordered.findIndex((event) => event.slug === slug);
  if (index === -1) {
    return { newer: null, older: null };
  }
  return {
    newer: ordered[index - 1] ?? null,
    older: ordered[index + 1] ?? null,
  };
}

/**
 * The photo set shown under an event: the gallery without the photo that is
 * already shown as the cover (same file).
 */
export function getEventPhotoSet<T extends { src: string }>(
  gallery: readonly T[],
  coverImage: string | undefined
): T[] {
  if (!coverImage) {
    return [...gallery];
  }
  return gallery.filter((photo) => photo.src !== coverImage);
}

/** Reads `?year=2025` from a query string; anything not in `years` means all years. */
export function parseYearParam(
  search: string,
  years: readonly string[]
): string | null {
  const year = new URLSearchParams(search).get("year")?.trim() ?? "";
  return years.includes(year) ? year : null;
}

/** "17:00" -> "17:00 ч."; text the editor already ended in „ч.“ is kept. */
export function formatEventTime(time: string | undefined): string | null {
  const trimmed = time?.trim();
  if (!trimmed) return null;
  return /\d$/.test(trimmed) ? `${trimmed} ч.` : trimmed;
}

/** One line with the time and the Сграда of an event, or null when neither is set. */
export function formatEventPlaceAndTime(
  event: Pick<EventSummary, "time" | "buildingLabel">
): string | null {
  const parts = [formatEventTime(event.time), event.buildingLabel].filter(
    (part): part is string => Boolean(part)
  );
  return parts.length > 0 ? parts.join(", ") : null;
}
