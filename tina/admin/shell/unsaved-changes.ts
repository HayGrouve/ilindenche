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
 * entry is `{ tinaForm }`, `tinaForm.finalForm` is a final-form instance);
 * their current values are compared with their initial values.
 */

import { hashPathOfUrl } from "./routes";

export const UNSAVED_CHANGES_MESSAGE =
  "Имате незапазени промени. Искате ли да излезете, без да ги запазите?";

interface FinalFormStateLike {
  submitting?: boolean;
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
 * already differs there.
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
export function isEffectivelyEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.every(isEffectivelyEmpty);
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).every(
      ([key, item]) => RICH_TEXT_MARKER_KEYS.has(key) || isEffectivelyEmpty(item)
    );
  }
  return false;
}

/**
 * A node of Tina's rich-text value (`{ type: "p", children: [...] }`, a text
 * leaf `{ type: "text", text: "…" }`).
 */
function isRichTextNode(value: Record<string, unknown>): boolean {
  return typeof value.type === "string" || Array.isArray(value.children);
}

function isEmptyTextLeaf(value: unknown): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const leaf = value as Record<string, unknown>;
  return (
    !Array.isArray(leaf.children) &&
    (leaf.type === undefined || leaf.type === "text") &&
    leaf.text === ""
  );
}

/**
 * The rich-text editor (Plate) rewrites the value as soon as it is clicked
 * into, without any edit: it gives block nodes an `id` and may add empty
 * text leaves (around links, at the end of a block). Tina does not save
 * either, and its own Save button stays disabled, so they are not changes.
 */
function richTextChildren(children: unknown[]): unknown[] {
  const kept = children.filter((child) => !isEmptyTextLeaf(child));
  return kept.length > 0 ? kept : children;
}

const RICH_TEXT_EDITOR_KEYS = new Set(["id"]);

/**
 * Deep comparison of saved and current values. Two "empty" values (missing,
 * "", [], false, an empty rich-text document …) count as the same, so a
 * field that is typed in and cleared again, or one an editor fills with its
 * empty shape on open, is not a change; neither are the rich-text editor's
 * own additions (see `richTextChildren`). `ignoredKeys` apply to the top
 * level only.
 */
export function sameContent(
  saved: unknown,
  current: unknown,
  ignoredKeys: ReadonlySet<string> = new Set()
): boolean {
  if (Object.is(saved, current)) return true;
  if (isEffectivelyEmpty(saved) && isEffectivelyEmpty(current)) return true;
  if (Array.isArray(saved) || Array.isArray(current)) {
    if (!Array.isArray(saved) || !Array.isArray(current)) return false;
    if (saved.length !== current.length) return false;
    return saved.every((item, index) => sameContent(item, current[index]));
  }
  if (
    saved !== null &&
    current !== null &&
    typeof saved === "object" &&
    typeof current === "object"
  ) {
    const a = saved as Record<string, unknown>;
    const b = current as Record<string, unknown>;
    const richText = isRichTextNode(a) || isRichTextNode(b);
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (ignoredKeys.has(key)) continue;
      if (richText && RICH_TEXT_EDITOR_KEYS.has(key)) continue;
      const before = a[key];
      const after = b[key];
      if (richText && key === "children" && Array.isArray(before) && Array.isArray(after)) {
        if (!sameContent(richTextChildren(before), richTextChildren(after))) return false;
        continue;
      }
      if (!sameContent(before, after)) return false;
    }
    return true;
  }
  return false;
}

/**
 * Compares the whole value tree with the form's initial values rather than
 * final-form's `dirty` / `dirtyFields`: those only cover fields that are
 * mounted, and while a list item's panel is open (a day of the menu) the
 * fields of the main form are not, so edits made there were invisible.
 */
export function formHasUnsavedChanges(form: TinaFormLike): boolean {
  const state = form.finalForm?.getState();
  if (!state) return false;
  // While Tina saves, and right after (it re-initialises the form with the
  // saved values), nothing is lost by leaving.
  if (state.submitting) return false;
  const ignored =
    form.crudType === "create" ? AUTO_FILLED_ON_CREATE : new Set<string>();
  return !sameContent(state.initialValues, state.values, ignored);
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
  /** Called after the URL changed (in-app navigation, back/forward). */
  onNavigated?(href: string): void;
}

/** Remove everything `installHistoryGuard` added. */
export type Uninstall = () => void;

export interface HistoryGuard {
  uninstall: Uninstall;
  /**
   * For actions that leave the page without a URL change the guard can see
   * first (Tina's „Изход“ logs out, then reloads): asks if there are unsaved
   * edits. On "yes" the page may unload without the browser's own prompt.
   */
  confirmLeavingPage(): boolean;
}

/** How long after "leave anyway" the page may unload without asking. */
const UNLOAD_ALLOWED_MS = 15000;

/**
 * After "leave anyway", Tina may still change the URL a few times while the
 * old form is being torn down; do not ask again during that moment.
 */
const BYPASS_MS = 1500;

export function installHistoryGuard(
  win: Window,
  options: HistoryGuardOptions
): HistoryGuard {
  const history = win.history;
  const originalPush = history.pushState;
  const originalReplace = history.replaceState;
  let bypassUntil = 0;
  let unloadAllowedUntil = 0;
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
      options.onNavigated?.(current.url);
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
    options.onNavigated?.(current.url);
  };
  win.addEventListener("popstate", onPopState, true);

  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (Date.now() < unloadAllowedUntil) return;
    if (!options.hasUnsavedChanges()) return;
    event.preventDefault();
    // Older browsers show (or at least need) a returnValue.
    event.returnValue = UNSAVED_CHANGES_MESSAGE;
  };
  win.addEventListener("beforeunload", onBeforeUnload);

  return {
    uninstall: () => {
      history.pushState = originalPush;
      history.replaceState = originalReplace;
      win.removeEventListener("popstate", onPopState, true);
      win.removeEventListener("beforeunload", onBeforeUnload);
    },
    confirmLeavingPage: () => {
      if (!options.hasUnsavedChanges()) return true;
      if (!options.confirmLeave(UNSAVED_CHANGES_MESSAGE)) return false;
      bypassUntil = Date.now() + BYPASS_MS;
      unloadAllowedUntil = Date.now() + UNLOAD_ALLOWED_MS;
      return true;
    },
  };
}
