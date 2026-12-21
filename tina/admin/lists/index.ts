import type { TinaCMS } from "tinacms";
import { loadSavedMenus } from "../../fields/menu-schedule";
import { loadProjectTitles } from "../../fields/project-titles";

/**
 * The key under which TinaCMS 3.15 keeps the sort order a list was last shown
 * in (`tinacms.admin.collection.list.page.<collection>`). There is no option
 * for a default order; without a saved one Tina sorts by the title text, so
 * menus came out as 07.12, 08.06, 14.12 …
 */
export const LIST_SORT_STORAGE_PREFIX = "tinacms.admin.collection.list.page";

/** Newest first: the date field each dated list is sorted by. */
export const NEWEST_FIRST_LISTS: Readonly<Record<string, string>> = {
  menu: "weekStart",
  event: "date",
  officialDocument: "publishedDate",
  album: "date",
};

/** Written exactly like the option value of Tina's „Sort by“ select. */
export function sortKeyValue(field: string): string {
  return JSON.stringify({ name: field, order: "desc" });
}

/** Tina's „Default“ order, by the title text. */
function isDefaultOrder(saved: string): boolean {
  try {
    return !(JSON.parse(saved) as { name?: unknown }).name;
  } catch {
    return true;
  }
}

/**
 * Sets the dated lists to newest first unless she picked another field.
 * „Default“ is replaced as well: it orders by the title text, which is
 * never what she wants for these lists.
 */
export function applyNewestFirstDefaults(
  storage: Pick<Storage, "getItem" | "setItem">
): void {
  for (const [collection, field] of Object.entries(NEWEST_FIRST_LISTS)) {
    const key = `${LIST_SORT_STORAGE_PREFIX}.${collection}`;
    const saved = storage.getItem(key);
    if (saved === null || isDefaultOrder(saved)) {
      storage.setItem(key, sortKeyValue(field));
    }
  }
}

/**
 * „Rename“ in a list row renames the file, which is the page address of an
 * event, document, album, group or project (old links and search results
 * stop working) and the week of a menu. File names are made automatically,
 * so the action is hidden in every list. The settings, the announcement and
 * the pages cannot be deleted, so Tina does not offer it there anyway.
 */
const HIDE_RENAME_CSS = `[data-test="renameOverflowButton"] { display: none !important; }`;

/**
 * Fields worth sorting a list by; Tina offers every text, date, number and
 * yes/no field („Поставете от Word“, bread notes, hidden fields …) and has no
 * per-field switch. „Default“ has an empty name.
 */
export const SORTABLE_FIELDS = [
  "",
  "title",
  "name",
  "weekStart",
  "date",
  "publishedDate",
  "category",
  "ageUnit",
  "status",
] as const;

/**
 * Hides the other sort options. Option values are Tina's JSON sort keys
 * (`{"name":"date","order":"desc"}`), which stay the same when the labels
 * are translated. (Chrome and Firefox hide such options; Safari shows them.)
 */
export const HIDE_UNSORTABLE_CSS = `select[name="sort"] option${SORTABLE_FIELDS.map(
  (name) => `:not([value*='"name":"${name}"'])`
).join("")} { display: none; }`;

/**
 * Hides „Default“ (Tina's order by the title text) in the dated lists, which
 * open newest first. The select does not say which list it belongs to, so a
 * dated list is told by its date field among the options.
 */
export const HIDE_DEFAULT_ORDER_IN_DATED_LISTS_CSS = `${[
  ...new Set(Object.values(NEWEST_FIRST_LISTS)),
]
  .map(
    (field) =>
      `select[name="sort"]:has(option[value*='"name":"${field}"']) option[value*='"name":""']`
  )
  .join(",\n")} { display: none; }`;

const LIST_CSS = [
  HIDE_RENAME_CSS,
  HIDE_UNSORTABLE_CSS,
  HIDE_DEFAULT_ORDER_IN_DATED_LISTS_CSS,
].join("\n");

function injectStyle(id: string, css: string): void {
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = css;
  document.head.appendChild(style);
}

/** `#/collections/menu`, `#/collections/new/menu`, `#/collections/duplicate/menu/…` */
export function isMenuRoute(hash: string): boolean {
  return /^#\/collections\/(?:(?:new|duplicate)\/)?menu(?:[/?]|$)/.test(hash);
}

/** The CMS of the last `installListSettings` call; listeners read this one. */
let latestCms: TinaCMS | undefined;
let listening = false;

const STARTUP_RETRIES = 10;
const RETRY_MS = 1000;

/** Runs `load` with the newest CMS, trying again while its API is not ready. */
function loadWithRetry(
  load: (cms: TinaCMS) => Promise<unknown>,
  attempt = 0
): void {
  const cms = latestCms;
  if (!cms) return;
  load(cms).catch(() => {
    if (attempt + 1 < STARTUP_RETRIES) {
      setTimeout(() => loadWithRetry(load, attempt + 1), RETRY_MS);
    }
  });
}

/**
 * Loads the saved menus (kept by `loadSavedMenus` for the dates of a new
 * menu form), trying again while the editor's API is not ready yet.
 */
function loadMenusWithRetry(attempt = 0): void {
  loadWithRetry(loadSavedMenus, attempt);
}

function refreshMenusOnMenuRoute(): void {
  if (isMenuRoute(window.location.hash)) loadMenusWithRetry(STARTUP_RETRIES - 1);
}

/**
 * List order, hidden „Rename“, and the saved menus and project titles:
 * loaded once at startup,
 * whatever the first screen, and again when a menu route is opened from the
 * address bar or Back/Forward, so a new menu form opens on the first week
 * without a menu. (In-app links use `pushState`, which fires no event; the
 * menu form loads the list itself and after every save.) Safe to call again:
 * the listeners are added once and use the newest CMS.
 */
export function installListSettings(cms: TinaCMS): void {
  const isNewCms = latestCms !== cms;
  latestCms = cms;
  try {
    applyNewestFirstDefaults(window.localStorage);
  } catch {
    // Private mode without storage: Tina's own order stays.
  }
  injectStyle("ilindenche-lists", LIST_CSS);

  if (!listening) {
    listening = true;
    window.addEventListener("hashchange", refreshMenusOnMenuRoute);
    window.addEventListener("popstate", refreshMenusOnMenuRoute);
  }
  if (isNewCms) {
    setTimeout(() => {
      loadMenusWithRetry();
      // Titles for the related-project rows of an event.
      loadWithRetry(loadProjectTitles);
    }, 0);
  }
}
