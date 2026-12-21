import type { TinaCMS } from "tinacms";
import { loadSavedMenus } from "../../fields/menu-schedule";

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

let installedFor: TinaCMS | undefined;

/**
 * List order, hidden „Rename“, and the saved menus loaded whenever she opens
 * the menu list, so a new menu form opens on the first week without a menu.
 */
export function installListSettings(cms: TinaCMS): void {
  if (installedFor === cms) return;
  installedFor = cms;
  try {
    applyNewestFirstDefaults(window.localStorage);
  } catch {
    // Private mode without storage: Tina's own order stays.
  }
  injectStyle("ilindenche-lists", HIDE_RENAME_CSS);

  const refreshMenus = () => {
    if (isMenuRoute(window.location.hash)) {
      loadSavedMenus(cms).catch(() => undefined);
    }
  };
  window.addEventListener("hashchange", refreshMenus);
  // The API may not answer before the editor is ready; the list visit loads it again.
  setTimeout(refreshMenus, 0);
}
