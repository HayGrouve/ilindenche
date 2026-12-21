import {
  addDaysIso,
  getMenuMondayIso,
  getWeekMondayIso,
  pickOneMenuPerWeek,
  selectMenuWeek,
} from "../../src/lib/menu-week";
import { toCanonicalMediaUrls } from "../../src/lib/media-url";
import { toSofiaCalendarDate } from "../../src/lib/sofia-date";
import { quoted } from "./button-labels";
import { parseDayMonthString } from "./menu-defaults";

/** A saved menu, as the editor needs it to say what the site shows when. */
export interface SavedMenu {
  /** File name without the extension. */
  slug: string;
  weekStart: string;
  pdfKindergarten?: string;
  pdfNursery?: string;
}

/** The menu in the open form. */
export interface EditedMenu {
  /** File name of the saved entry; undefined for a new one. */
  slug?: string;
  weekStart?: unknown;
  weekEnd?: unknown;
  weekLabel?: unknown;
  days?: unknown;
  pdfKindergarten?: unknown;
  pdfNursery?: unknown;
  /** First day, days and PDFs as they were saved before the edits. */
  savedWeekStart?: unknown;
  savedDays?: unknown;
  savedPdfKindergarten?: unknown;
  savedPdfNursery?: unknown;
  /** A new form in which nothing has been entered yet. */
  isUntouched?: boolean;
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

/** The first date in the days (`14.12`) that is not in the week of `monday`. */
function findDateOutsideWeek(days: unknown, monday: string): string | undefined {
  if (!Array.isArray(days)) return undefined;
  const week = Array.from({ length: 7 }, (_, i) =>
    formatDate(addDaysIso(monday, i)).slice(0, 5)
  );
  return days
    .map((day: { date?: string } | null) => parseDayMonthString(day?.date))
    .flatMap((date) =>
      date
        ? [[date.day, date.month].map((n) => String(n).padStart(2, "0")).join(".")]
        : []
    )
    .find((date) => !week.includes(date));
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

const PDF_FIELDS = [
  { key: "pdfKindergarten", saved: "savedPdfKindergarten", label: "Детска градина" },
  { key: "pdfNursery", saved: "savedPdfNursery", label: "Ясла" },
] as const;

/** One spelling for a media address, whichever host the field shows. */
function readPdf(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  return toCanonicalMediaUrls(value.trim());
}

function joinProblems(problems: readonly string[]): string | undefined {
  return problems.length > 0 ? problems.join(" ") : undefined;
}

/**
 * Each PDF of another week's menu in this one, in Bulgarian. „Duplicate“
 * copies last week's PDFs, which would put a stale, signed menu on the site
 * under the new dates. A PDF that was already saved with this menu is not
 * checked again.
 */
export function findStalePdfProblems(
  menu: EditedMenu,
  saved: readonly SavedMenu[]
): string[] {
  return PDF_FIELDS.flatMap((field) => {
    const pdf = readPdf(menu[field.key]);
    if (!pdf || (menu.slug && pdf === readPdf(menu[field.saved]))) return [];
    const owner = saved.find(
      (other) =>
        other.slug !== menu.slug &&
        (readPdf(other.pdfKindergarten) === pdf ||
          readPdf(other.pdfNursery) === pdf)
    );
    return owner
      ? [
          `PDF документът за ${field.label} е от менюто за седмица ${formatWeek(getMenuMondayIso(owner))}. Махнете го (кошчето до файла) или качете PDF документа за тази седмица.`,
        ]
      : [];
  });
}

/**
 * Every reason this menu must not be saved as it is, in Bulgarian, so Save
 * names them all at once. Every week needs its own entry: saving another week
 * over an old one would take the old menu off the site.
 */
export function findMenuWeekProblems(
  menu: EditedMenu,
  saved: readonly SavedMenu[]
): string[] {
  const weekStart = readDate(menu.weekStart);
  if (!weekStart) return []; // The required check names the empty date.
  const monday = getMenuMondayIso({ weekStart });
  const week = formatWeek(monday);
  const problems: string[] = [];

  const savedWeekStart = menu.slug ? readDate(menu.savedWeekStart) : undefined;
  if (savedWeekStart) {
    const savedMonday = getMenuMondayIso({ weekStart: savedWeekStart });
    if (savedMonday !== monday) {
      problems.push(`Това е менюто за седмица ${formatWeek(savedMonday)}. Ако го запазите за седмица ${week}, старото меню ще изчезне от сайта. Натиснете ${quoted("reset")} и направете ново меню: „Седмично меню“ → ${quoted("create")}. Ако само датата е сгрешена, направете ново меню с вярната дата и изтрийте това.`);
    }
  }

  if (!menu.slug && getOthersInWeek(monday, undefined, saved).length > 0) {
    problems.push(`За седмица ${week} вече има меню. За да го промените, отворете го от списъка. За друга седмица поставете нейната таблица или сменете датите.`);
  }

  const weekEnd = readDate(menu.weekEnd);
  if (weekEnd && (weekEnd < weekStart || getWeekMondayIso(weekEnd) !== monday)) {
    problems.push(`Двете дати не са от една седмица: ${formatDate(weekStart)} и ${formatDate(weekEnd)}. Поправете „Понеделник“ и „Петък“.`);
  }

  const labelDate =
    typeof menu.weekLabel === "string"
      ? /^\s*(\d{2}\.\d{2})(?!\d)/.exec(menu.weekLabel)?.[1]
      : undefined;
  if (labelDate && labelDate !== formatDate(weekStart).slice(0, 5)) {
    problems.push(`Периодът „${String(menu.weekLabel).trim()}“ не отговаря на началната дата ${formatDate(weekStart)}. Поправете едното от двете.`);
  }

  const wrongDate = findDateOutsideWeek(menu.days, monday);
  // An old entry that was saved like this can still be edited.
  const wasSaved =
    menu.slug && findDateOutsideWeek(menu.savedDays, monday) === wrongDate;
  if (wrongDate && !wasSaved) {
    problems.push(`В дните от менюто има дата ${wrongDate}, а менюто е за седмица ${week}. Поставете таблицата за тази седмица или поправете датите в „Дни от седмицата“.`);
  }
  return [...problems, ...findStalePdfProblems(menu, saved)];
}

/** All of `findMenuWeekProblems` in one message, or undefined. */
export function findMenuWeekProblem(
  menu: EditedMenu,
  saved: readonly SavedMenu[]
): string | undefined {
  return joinProblems(findMenuWeekProblems(menu, saved));
}

/**
 * Tells, from each form state, when a save has just gone through, so the
 * notice reloads the saved menus once. That is the moment the form stops
 * submitting and has no unsaved changes left: a refused save (see
 * save-refusal.ts) leaves her changes unsaved, and final-form's
 * `submitSucceeded` stays true after one, so it cannot be used.
 */
export function createSaveWatcher(): (state: {
  submitting?: boolean;
  pristine?: boolean;
}) => boolean {
  let wasSubmitting = false;
  return ({ submitting = false, pristine = false }) => {
    const done = wasSubmitting && !submitting && pristine;
    wasSubmitting = submitting;
    return done;
  };
}

export interface MenuSchedule {
  /**
   * `problem`: the menu cannot be saved, or the site ignores one of two.
   * `start`: a new form that still needs a table or other dates.
   */
  tone: "live" | "waiting" | "past" | "problem" | "start";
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
  if (problem && menu.isUntouched) {
    return {
      tone: "start",
      message: `За седмица ${formatWeek(getMenuMondayIso({ weekStart }))} вече има меню. Поставете таблицата за друга седмица и датите ще се сменят сами. Ако качвате само PDF, сменете „Понеделник (начална дата)“ по-долу: петъкът и периодът се сменят сами.`,
      ...base,
    };
  }
  if (problem) return { tone: "problem", message: problem, ...base };

  const monday = getMenuMondayIso({ weekStart });
  const others = getOthersInWeek(monday, menu.slug, saved);
  if (menu.slug && others.length > 0) {
    const self = { slug: menu.slug, weekStart };
    const isUsed = pickOneMenuPerWeek([self, ...others])[0].slug === menu.slug;
    return {
      tone: "problem",
      message: `За седмица ${formatWeek(monday)} има повече от едно меню. Сайтът използва само ${isUsed ? "това" : "другото"}. Изтрийте излишното от списъка (⋮ → ${quoted("delete")}).`,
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
    edges { node { weekStart pdfKindergarten pdfNursery _sys { filename } } }
  }
}`;

let rememberedMenus: SavedMenu[] = [];

/**
 * The menus from the last `loadSavedMenus`, for what must be known without
 * waiting (the dates of a new menu form). Empty until the first load.
 */
export function getRememberedSavedMenus(): readonly SavedMenu[] {
  return rememberedMenus;
}

export async function loadSavedMenus(cms: TinaRequester): Promise<SavedMenu[]> {
  const data = (await cms.api.tina?.request(SAVED_MENUS_QUERY, {
    variables: {},
  })) as {
    menuConnection?: {
      edges?:
        | ({
            node?: {
              weekStart?: string | null;
              pdfKindergarten?: string | null;
              pdfNursery?: string | null;
              _sys: { filename: string };
            } | null;
          } | null)[]
        | null;
    };
  } | undefined;
  const menus = (data?.menuConnection?.edges ?? []).flatMap(
    (edge): SavedMenu[] => {
      const node = edge?.node;
      const weekStart = readDate(node?.weekStart);
      if (!node || !weekStart) return [];
      const pdfKindergarten = readPdf(node.pdfKindergarten);
      const pdfNursery = readPdf(node.pdfNursery);
      return [
        {
          slug: node._sys.filename,
          weekStart,
          ...(pdfKindergarten ? { pdfKindergarten } : {}),
          ...(pdfNursery ? { pdfNursery } : {}),
        },
      ];
    }
  );
  rememberedMenus = menus;
  return menus;
}
