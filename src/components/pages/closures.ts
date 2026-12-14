import type { Closure, ClosureBuilding } from "@/lib/types";

/** „Сграда“ labels for a closure or a specialist (client-safe: no zod). */
export const CLOSURE_BUILDING_LABELS: Readonly<
  Record<ClosureBuilding, string>
> = {
  both: "Сграда 1 и Сграда 2",
  "building-1": "Сграда 1",
  "building-2": "Сграда 2",
};

/**
 * Closures that have not ended by `todayIso` (`YYYY-MM-DD`, Sofia time),
 * earliest first. A period that is under way today counts as upcoming.
 */
export function getUpcomingClosures(
  closures: readonly Closure[],
  todayIso: string
): Closure[] {
  return closures
    .filter((closure) => closure.to >= todayIso)
    .sort(
      (a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)
    );
}

/** The closure under way today or the next one, or null when none is left. */
export function getNextClosure(
  closures: readonly Closure[],
  todayIso: string
): Closure | null {
  return getUpcomingClosures(closures, todayIso)[0] ?? null;
}

/** True when `todayIso` falls inside the closure (first and last day included). */
export function isClosureOngoing(
  closure: Pick<Closure, "from" | "to">,
  todayIso: string
): boolean {
  return closure.from <= todayIso && todayIso <= closure.to;
}

function splitIso(isoDate: string): { day: string; month: string; year: string } {
  const [year = "", month = "", day = ""] = isoDate.split("-");
  return { day, month, year };
}

/**
 * „24.12 – 02.01“ (short) or „24.12.2026 – 02.01.2027 г.“ (with year);
 * a single day is „24.12“ / „24.12.2026 г.“.
 */
export function formatClosureRange(
  closure: Pick<Closure, "from" | "to">,
  options: { withYear?: boolean } = {}
): string {
  const from = splitIso(closure.from);
  const to = splitIso(closure.to);
  if (!options.withYear) {
    const start = `${from.day}.${from.month}`;
    return closure.from === closure.to
      ? start
      : `${start} – ${to.day}.${to.month}`;
  }
  const start = `${from.day}.${from.month}.${from.year}`;
  return closure.from === closure.to
    ? `${start} г.`
    : `${start} – ${to.day}.${to.month}.${to.year} г.`;
}
