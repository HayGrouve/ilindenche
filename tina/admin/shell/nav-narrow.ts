/**
 * Below the desktop width Tina's nav opens with ☰ and stays open after an
 * entry is picked (the same page component stays mounted, e.g. from one
 * collection list to another). Close it right after a link in it is used,
 * through its own ✕ button (the first child of the nav holds the header with
 * that button), so Tina's open/closed state stays in step.
 */

interface ElementLike {
  closest(selector: string): ElementLike | null;
  querySelector(selector: string): { click(): void } | null;
  classList: { contains(name: string): boolean };
  isConnected: boolean;
}

export interface NarrowNavOptions {
  navSelector: string;
  desktopMinWidth: number;
}

export function closeNavAfterPick(
  doc: Pick<Document, "addEventListener" | "removeEventListener">,
  win: Pick<Window, "innerWidth" | "setTimeout">,
  { navSelector, desktopMinWidth }: NarrowNavOptions
): () => void {
  const onClick = (event: Event) => {
    if (win.innerWidth >= desktopMinWidth) return;
    const target = event.target as ElementLike | null;
    const link = typeof target?.closest === "function" ? target.closest("a[href]") : null;
    const nav = link?.closest(navSelector);
    if (!nav || nav.classList.contains("hidden")) return;
    // Let the link navigate first; a remounted page brings a closed nav.
    win.setTimeout(() => {
      if (!nav.isConnected || nav.classList.contains("hidden")) return;
      nav.querySelector(":scope > div:first-child > button")?.click();
    }, 0);
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}

export interface StartEntryOptions {
  /** Any of Tina's navs (the sidebar and the editing panel's menu). */
  navSelector: string;
  /** The "Начало" entry when Tina renders it as a button. */
  buttonSelector: string;
  startHash: string;
}

/**
 * The menu of Tina's editing panel lists screens as buttons that open the
 * screen in a modal over the page (the URL stays the same, and links on the
 * start screen then change the page underneath it). For "Начало" go to the
 * start screen's route instead, like the sidebar link does, and close that
 * menu with its ✕.
 */
export function routeStartEntry(
  doc: Pick<Document, "addEventListener" | "removeEventListener">,
  win: { location: { hash: string } },
  { navSelector, buttonSelector, startHash }: StartEntryOptions
): () => void {
  const onClick = (event: Event) => {
    const target = event.target as ElementLike | null;
    if (typeof target?.closest !== "function") return;
    const button = target.closest(buttonSelector);
    const nav = button?.closest(navSelector);
    if (!button || !nav) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    win.location.hash = startHash;
    nav.querySelector(":scope > div:first-child > button")?.click();
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}

/**
 * Tina's „Изход“ (Log Out) button: lucide's `LogOut` icon followed by the
 * text, in every copy of the nav.
 */
export const LOGOUT_BUTTON_SELECTOR = "button:has(> svg.lucide-log-out)";

export interface LogoutGuardOptions {
  /** Any of Tina's navs (the sidebar and the editing panel's menu). */
  navSelector: string;
  /** Asks about unsaved changes; false keeps her on the page. */
  confirmLeavingPage(): boolean;
}

/**
 * Tina logs out first and reloads afterwards, so the unsaved-changes question
 * would only come (in the browser's own words) once she is already logged
 * out. Ask before Tina's handler runs; "cancel" stops the click.
 */
export function guardLogout(
  doc: Pick<Document, "addEventListener" | "removeEventListener">,
  { navSelector, confirmLeavingPage }: LogoutGuardOptions
): () => void {
  const onClick = (event: Event) => {
    const target = event.target as ElementLike | null;
    if (typeof target?.closest !== "function") return;
    const button = target.closest(LOGOUT_BUTTON_SELECTOR);
    if (!button?.closest(navSelector)) return;
    if (confirmLeavingPage()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}

interface NavElementLike extends ElementLike {
  matches(selector: string): boolean;
  getBoundingClientRect(): { right: number };
}

export interface OverlayNavOptions {
  /** The admin sidebar, which lies over the page below `desktopMinWidth`. */
  navSelector: string;
  desktopMinWidth: number;
  /**
   * The dimmed backdrop of the editing panel's menu; clicking it closes that
   * menu (Tina's own handler, which only ever closes).
   */
  panelMenuBackdropSelector: string;
}

/**
 * Below the desktop width the opened sidebar has a dimmed backdrop (CSS: the
 * nav's `::after`, so clicks on it reach the nav element itself, to the right
 * of its box). A click there closes the nav instead of reaching the page.
 * Escape closes the sidebar and the editing panel's menu.
 */
export function closeOverlayNav(
  doc: Pick<Document, "addEventListener" | "removeEventListener" | "querySelector">,
  win: Pick<Window, "innerWidth">,
  { navSelector, desktopMinWidth, panelMenuBackdropSelector }: OverlayNavOptions
): () => void {
  const closeButton = ":scope > div:first-child > button";
  const openNav = () =>
    win.innerWidth < desktopMinWidth
      ? (doc.querySelector(`${navSelector}:not(.hidden)`) as NavElementLike | null)
      : null;

  const onClick = (event: Event) => {
    const nav = openNav();
    if (!nav || (event.target as unknown) !== nav) return;
    const x = (event as MouseEvent).clientX;
    if (typeof x !== "number" || x < nav.getBoundingClientRect().right) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    nav.querySelector(closeButton)?.click();
  };
  const onKeyDown = (event: Event) => {
    if ((event as KeyboardEvent).key !== "Escape" || event.defaultPrevented) return;
    const nav = openNav();
    if (nav) nav.querySelector(closeButton)?.click();
    (doc.querySelector(panelMenuBackdropSelector) as { click(): void } | null)?.click();
  };
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("keydown", onKeyDown);
  return () => {
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("keydown", onKeyDown);
  };
}
