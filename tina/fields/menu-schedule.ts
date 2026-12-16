import {
  addDaysIso,
  getMenuMondayIso,
  getWeekMondayIso,
  pickOneMenuPerWeek,
  selectMenuWeek,
} from "../../src/lib/menu-week";
import { toSofiaCalendarDate } from "../../src/lib/sofia-date";

/** A saved menu, as the editor needs it to say what the site shows when. */
export interface SavedMenu {
  /** File name without the extension. */
  slug: string;
  weekStart: string;
}

/** The menu in the open form. */
export interface EditedMenu {
  /** File name of the saved entry; undefined for a new one. */
  slug?: string;
  weekStart?: unknown;
  weekEnd?: unknown;
  weekLabel?: unknown;
  /** First day as it was saved before the edits. */
  savedWeekStart?: unknown;
}

/** File name without folder and extension: `2026-12-14`. */
export function getMenuSlug(path: string): string {
  return path.split("/").pop()?.replace(/\.json$/, "") ?? path;
}

function readDate(value: unknown): string | undefined {
  return typeof value === "string" || value instanceof Date
    ? toSofiaCalendarDate(value)
    : undefined;
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
}

/** „21.12 – 25.12.2026“ for the week that starts on `monday`. */
function formatWeek(monday: string): string {
  return `${formatDate(monday).slice(0, 5)} – ${formatDate(addDaysIso(monday, 4))}`;
}

function getOthersInWeek(
  monday: string,
  slug: string | undefined,
  saved: readonly SavedMenu[]
): SavedMenu[] {
  return saved.filter(
    (menu) => menu.slug !== slug && getMenuMondayIso(menu) === monday
  );
}

/**
 * Why this menu must not be saved as it is, in Bulgarian, or undefined. Every
 * week needs its own entry: saving another week over an old one would take the
 * old menu off the site.
 */
export function findMenuWeekProblem(
  menu: EditedMenu,
  saved: readonly SavedMenu[]
): string | undefined {
  const weekStart = readDate(menu.weekStart);
  if (!weekStart) return undefined; // The required date field says so itself.
  const monday = getMenuMondayIso({ weekStart });
  const week = formatWeek(monday);

  const savedWeekStart = menu.slug ? readDate(menu.savedWeekStart) : undefined;
  if (savedWeekStart) {
    const savedMonday = getMenuMondayIso({ weekStart: savedWeekStart });
    if (savedMonday !== monday) {
      return `Това е менюто за седмица ${formatWeek(savedMonday)}. Ако го запазите за седмица ${week}, старото меню ще изчезне от сайта. Натиснете „Reset“ и направете ново меню: „Седмично меню“ → „Add File“. Ако само датата е сгрешена, направете ново меню с вярната дата и изтрийте това.`;
    }
  }

  if (!menu.slug && getOthersInWeek(monday, undefined, saved).length > 0) {
    return `За седмица ${week} вече има меню. За да го промените, отворете го от списъка. За друга седмица поставете нейната таблица или сменете датите.`;
  }

  const weekEnd = readDate(menu.weekEnd);
  if (weekEnd && (weekEnd < weekStart || getWeekMondayIso(weekEnd) !== monday)) {
    return `Двете дати не са от една седмица: ${formatDate(weekStart)} и ${formatDate(weekEnd)}. Поправете „Понеделник“ и „Петък“.`;
  }

  const labelDate =
    typeof menu.weekLabel === "string"
      ? /^\s*(\d{2}\.\d{2})(?!\d)/.exec(menu.weekLabel)?.[1]
      : undefined;
  if (labelDate && labelDate !== formatDate(weekStart).slice(0, 5)) {
    return `Периодът „${String(menu.weekLabel).trim()}“ не отговаря на началната дата ${formatDate(weekStart)}. Поправете едното от двете.`;
  }
  return undefined;
}

export interface MenuSchedule {
  /** `problem`: the menu cannot be saved, or the site ignores one of two. */
  tone: "live" | "waiting" | "past" | "problem";
  /** What happens with the menu in the form. */
  message: string;
  /** What parents see now. */
  now: string;
  /** Saved menus that wait for their Monday, the nearest first. */
  waiting: string[];
}

/** What the site does with the menu in the form, and what it shows now. */
export function describeMenuSchedule(
  menu: EditedMenu,
  saved: readonly SavedMenu[],
  todayIso: string
): MenuSchedule | null {
  const weekStart = readDate(menu.weekStart);
  const thisMonday = getWeekMondayIso(todayIso);
  const shown = selectMenuWeek(saved, todayIso);
  const shownWeek = shown.menu ? formatWeek(getMenuMondayIso(shown.menu)) : "";
  const now =
    shown.status === "current"
      ? `Сега на сайта: менюто за седмица ${shownWeek}.`
      : shown.status === "stale"
        ? `За тази седмица няма меню. Сайтът показва предишното, за седмица ${shownWeek}, с бележка за родителите.`
        : "За тази седмица няма меню и сайтът казва това на родителите.";
  const waiting = pickOneMenuPerWeek(saved)
    .map(getMenuMondayIso)
    .filter((monday) => monday > thisMonday)
    .reverse()
    .map((monday) => `Седмица ${formatWeek(monday)}: от понеделник, ${formatDate(monday)}`);
  if (!weekStart) return null;

  const base = { now, waiting };
  const problem = findMenuWeekProblem(menu, saved);
  if (problem) return { tone: "problem", message: problem, ...base };

  const monday = getMenuMondayIso({ weekStart });
  const others = getOthersInWeek(monday, menu.slug, saved);
  if (menu.slug && others.length > 0) {
    const self = { slug: menu.slug, weekStart };
    const isUsed = pickOneMenuPerWeek([self, ...others])[0].slug === menu.slug;
    return {
      tone: "problem",
      message: `За седмица ${formatWeek(monday)} има повече от едно меню. Сайтът използва само ${isUsed ? "това" : "другото"}. Изтрийте излишното от списъка (⋮ → „Delete“).`,
      ...base,
    };
  }

  const prefix = menu.slug ? "Това меню" : "След като го запазите, това меню";
  if (monday > thisMonday) {
    return {
      tone: "waiting",
      message: `${prefix} ще чака. Сайтът ще го покаже сам в понеделник, ${formatDate(monday)}, в 00:00 ч.`,
      ...base,
    };
  }
  if (monday === thisMonday) {
    return {
      tone: "live",
      message: `${prefix} се показва на сайта до неделя, ${formatDate(addDaysIso(monday, 6))}, включително.`,
      ...base,
    };
  }
  return {
    tone: "past",
    message: `${prefix} е за минала седмица и няма да се показва като текущо.`,
    ...base,
  };
}

interface TinaRequester {
  api: {
    tina?: {
      request: (
        query: string,
        options: { variables: Record<string, unknown> }
      ) => Promise<unknown>;
    };
  };
}

/** The newest saved menus (files are named by date, so the last ones). */
const SAVED_MENUS_QUERY = `query SavedMenus {
  menuConnection(last: 60) {
    edges { node { weekStart _sys { filename } } }
  }
}`;

export async function loadSavedMenus(cms: TinaRequester): Promise<SavedMenu[]> {
  const data = (await cms.api.tina?.request(SAVED_MENUS_QUERY, {
    variables: {},
  })) as {
    menuConnection?: {
      edges?:
        | ({
            node?: {
              weekStart?: string | null;
              _sys: { filename: string };
            } | null;
          } | null)[]
        | null;
    };
  } | undefined;
  return (data?.menuConnection?.edges ?? []).flatMap((edge) => {
    const weekStart = readDate(edge?.node?.weekStart);
    return edge?.node && weekStart
      ? [{ slug: edge.node._sys.filename, weekStart }]
      : [];
  });
}
