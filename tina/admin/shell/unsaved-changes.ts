/**
 * Asks before leaving a Tina form with unsaved edits.
 *
 * Tina 3.15 has no such guard and its admin uses a plain `HashRouter`
 * (react-router 7), which cannot block navigation. So the guard sits one
 * level lower, on the browser history:
 * - `history.pushState` / `replaceState` are wrapped: every in-app link,
 *   breadcrumb and sidebar entry goes through react-router's `navigate()`,
 *   which calls `pushState` and then re-reads `window.location`. Skipping the
 *   call therefore leaves the router where it was.
 * - Back/forward and typed hashes fire `popstate`. A capture listener on
 *   `window` runs before react-router's own listener; on "Cancel" it stops
 *   the event and puts the form's URL back.
 * - Closing or reloading the tab uses `beforeunload` (the browser shows its
 *   own wording there; custom text is not allowed).
 *
 * Which forms are open comes from `cms.state.forms` (Tina's reducer; each
 * entry is `{ tinaForm }`, `tinaForm.finalForm` is a final-form instance).
 */

import { hashPathOfUrl } from "./routes";

export const UNSAVED_CHANGES_MESSAGE =
  "Имате незапазени промени. Да ги изоставите ли?";

interface FinalFormStateLike {
  submitting?: boolean;
  dirtyFields?: Record<string, boolean | undefined>;
  values?: unknown;
  initialValues?: unknown;
}

export interface TinaFormLike {
  crudType?: string;
  finalForm?: { getState(): FinalFormStateLike };
}

/**
 * Fields Tina itself fills in on a new document: the file name is derived
 * from the title/date as soon as the form opens, so an untouched "new" form
 * is already dirty on that field.
 */
const AUTO_FILLED_ON_CREATE = new Set(["filename"]);

/** Keys that mark a rich-text node rather than hold content. */
const RICH_TEXT_MARKER_KEYS = new Set(["type", "id"]);

/**
 * True for "nothing entered": missing, blank text, false, empty lists and
 * objects, and an empty rich-text document (`{ type: "root", children:
 * [{ type: "p", id, children: [{ type: "text", text: "" }] }] }`), which the
 * rich-text editor writes into a new form as soon as it opens.
 */
export function isBlankValue(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.every(isBlankValue);
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).every(
      ([key, item]) => RICH_TEXT_MARKER_KEYS.has(key) || isBlankValue(item)
    );
  }
  return false;
}

/** final-form field name (`days.0.meals`, `days[0].meals`) → value. */
export function valueAtPath(source: unknown, path: string): unknown {
  let current = source;
  for (const key of path.split(/[.[\]]+/).filter(Boolean)) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export function formHasUnsavedChanges(form: TinaFormLike): boolean {
  const state = form.finalForm?.getState();
  if (!state) return false;
  // While Tina saves, and right after (it re-initialises the form with the
  // saved values), nothing is lost by leaving.
  if (state.submitting) return false;
  const ignored =
    form.crudType === "create" ? AUTO_FILLED_ON_CREATE : new Set<string>();
  return Object.entries(state.dirtyFields ?? {}).some(([name, dirty]) => {
    if (dirty !== true || ignored.has(name)) return false;
    // Blank before and blank now (e.g. typed and deleted again, or filled
    // in by an editor on open) loses nothing.
    return !(
      isBlankValue(valueAtPath(state.initialValues, name)) &&
      isBlankValue(valueAtPath(state.values, name))
    );
  });
}

export function anyFormHasUnsavedChanges(
  forms: readonly { tinaForm?: TinaFormLike }[] | undefined
): boolean {
  return (forms ?? []).some(
    (entry) => !!entry?.tinaForm && formHasUnsavedChanges(entry.tinaForm)
  );
}

export interface HistoryGuardOptions {
  /** Unsaved edits right now? */
  hasUnsavedChanges(): boolean;
  /** Ask the user; true = leave anyway. */
  confirmLeave(message: string): boolean;
  /**
   * Rewrites the target of an in-app navigation (used to send Tina's English
   * dashboard `#/` to the start screen). Return the URL unchanged otherwise.
   */
  rewriteUrl?(
    url: string | URL | null | undefined
  ): string | URL | null | undefined;
}

/** Remove everything `installHistoryGuard` added. */
export type Uninstall = () => void;

/**
 * After "leave anyway", Tina may still change the URL a few times while the
 * old form is being torn down; do not ask again during that moment.
 */
const BYPASS_MS = 1500;

export function installHistoryGuard(
  win: Window,
  options: HistoryGuardOptions
): Uninstall {
  const history = win.history;
  const originalPush = history.pushState;
  const originalReplace = history.replaceState;
  let bypassUntil = 0;
  let current = { url: win.location.href, state: history.state as unknown };

  const pathOf = (url: string | URL | null | undefined) =>
    hashPathOfUrl(url ?? win.location.href, win.location.href);

  const mayLeave = (targetPath: string | null): boolean => {
    if (targetPath === null || targetPath === pathOf(current.url)) return true;
    if (Date.now() < bypassUntil) return true;
    if (!options.hasUnsavedChanges()) return true;
    if (options.confirmLeave(UNSAVED_CHANGES_MESSAGE)) {
      bypassUntil = Date.now() + BYPASS_MS;
      return true;
    }
    return false;
  };

  const wrap = (original: History["pushState"]): History["pushState"] =>
    function guarded(this: History, data, unused, url) {
      const target = options.rewriteUrl ? options.rewriteUrl(url) : url;
      if (!mayLeave(pathOf(target))) return;
      original.call(history, data, unused, target);
      current = { url: win.location.href, state: history.state };
    };

  history.pushState = wrap(originalPush);
  history.replaceState = wrap(originalReplace);

  const onPopState = (event: PopStateEvent) => {
    const arrived = win.location.href;
    if (!mayLeave(pathOf(arrived))) {
      // Keep react-router from seeing the step, and put the form back.
      event.stopImmediatePropagation();
      originalPush.call(history, current.state, "", current.url);
      return;
    }
    const rewritten = options.rewriteUrl ? options.rewriteUrl(arrived) : arrived;
    if (rewritten !== arrived && rewritten) {
      originalReplace.call(history, history.state, "", rewritten);
    }
    current = { url: win.location.href, state: history.state };
  };
  win.addEventListener("popstate", onPopState, true);

  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!options.hasUnsavedChanges()) return;
    event.preventDefault();
    // Older browsers show (or at least need) a returnValue.
    event.returnValue = UNSAVED_CHANGES_MESSAGE;
  };
  win.addEventListener("beforeunload", onBeforeUnload);

  return () => {
    history.pushState = originalPush;
    history.replaceState = originalReplace;
    win.removeEventListener("popstate", onPopState, true);
    win.removeEventListener("beforeunload", onBeforeUnload);
  };
}
