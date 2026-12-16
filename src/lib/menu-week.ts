import type { WeeklyMenu } from "./types";

/**
 * Which Седмично меню belongs to which week. The one rule for the site, the
 * archive and the CMS. Dates are plain `YYYY-MM-DD` in Europe/Sofia; a week
 * runs from Monday to Sunday, so on the weekend the past five days' menu still
 * is „this week“. No Node APIs: safe to import from client components.
 */

type MenuWeek = Pick<WeeklyMenu, "slug" | "weekStart">;

function toUtcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** Adds `days` calendar days to an ISO `YYYY-MM-DD` date. */
export function addDaysIso(isoDate: string, days: number): string {
  const date = toUtcDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 1 = Monday … 7 = Sunday. */
function isoWeekday(isoDate: string): number {
  return toUtcDate(isoDate).getUTCDay() || 7;
}

/** The Monday of the Mon–Sun week that contains `isoDate`. */
export function getWeekMondayIso(isoDate: string): string {
  return addDaysIso(isoDate, 1 - isoWeekday(isoDate));
}

/**
 * The Monday of the week a menu is for. Only its first day counts, so a wrong
 * last day cannot keep a menu on the site for longer. A menu that „starts“ on
 * a weekend (a date picked one day early) is for the week that follows.
 */
export function getMenuMondayIso(menu: Pick<WeeklyMenu, "weekStart">): string {
  const monday = getWeekMondayIso(menu.weekStart);
  return isoWeekday(menu.weekStart) > 5 ? addDaysIso(monday, 7) : monday;
}

/**
 * One menu per week, newest week first. When two entries are for the same
 * week, the one named after its Monday (`2026-12-14.json`, as the CMS names
 * them) wins; otherwise the last one by name.
 */
export function pickOneMenuPerWeek<T extends MenuWeek>(menus: readonly T[]): T[] {
  const byMonday = new Map<string, T>();
  for (const menu of menus) {
    const monday = getMenuMondayIso(menu);
    const kept = byMonday.get(monday);
    const wins =
      !kept ||
      menu.slug === monday ||
      (kept.slug !== monday && menu.slug > kept.slug);
    if (wins) byMonday.set(monday, menu);
  }
  return [...byMonday.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([, menu]) => menu);
}

/**
 * - `current`: the menu of the week that contains today.
 * - `stale`: this week has no menu; the newest past one, to be shown as such.
 * - `none`: nothing for this week or before it.
 */
export type MenuWeekStatus = "current" | "stale" | "none";

export interface MenuWeekSelection<T extends MenuWeek> {
  menu: T | null;
  status: MenuWeekStatus;
  /** Past weeks other than `menu`, newest first. */
  archive: T[];
}

/**
 * Picks the Седмично меню for `todayIso`. A menu for a later week is never
 * returned: it waits until its Monday, 00:00 in Sofia.
 */
export function selectMenuWeek<T extends MenuWeek>(
  menus: readonly T[],
  todayIso: string
): MenuWeekSelection<T> {
  const monday = getWeekMondayIso(todayIso);
  const [menu, ...archive] = pickOneMenuPerWeek(menus).filter(
    (candidate) => getMenuMondayIso(candidate) <= monday
  );
  if (!menu) return { menu: null, status: "none", archive: [] };
  return {
    menu,
    status: getMenuMondayIso(menu) === monday ? "current" : "stale",
    archive,
  };
}

/**
 * The menus a page needs to choose from in the browser, newest first: this
 * week and later ones, plus the `pastCount` newest past weeks.
 */
export function selectRecentWeeklyMenus<T extends MenuWeek>(
  menus: readonly T[],
  todayIso: string,
  pastCount = 3
): T[] {
  const monday = getWeekMondayIso(todayIso);
  const perWeek = pickOneMenuPerWeek(menus);
  const firstPast = perWeek.findIndex((menu) => getMenuMondayIso(menu) < monday);
  return firstPast === -1
    ? perWeek
    : perWeek.slice(0, firstPast + Math.max(0, pastCount));
}
