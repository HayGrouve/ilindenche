/**
 * CSS for the editor shell. Tina's admin only ships the Tailwind classes Tina
 * itself uses, so the start screen has its own `ilc-` classes, with colours
 * taken from Tina's palette (gray-700 #433e52, blue-600 #0574e4, ...).
 *
 * The sidebar part relies on these Tina 3.15 internals (`tinacms/dist/
 * index.js`; `tests/admin-shell-tina-contract.test.ts` checks they are still
 * there):
 * - `DefaultWrapper` renders `div.flex.items-stretch.h-dvh.overflow-hidden`
 *   with the nav and `div.w-full.relative` (the page) as its children.
 * - The nav (`Nav`) is `div.relative.z-30.flex.flex-col ... border-r w-96`,
 *   plus `hidden` while its `NavProvider` (defaultOpen: false) is closed.
 *   The open/closed state lives in React context we cannot reach, so on
 *   desktop the CSS simply keeps the nav shown and hides the two toggles
 *   (☰ in page headers: `div.py-2 > div.flex.items-center.gap-4 >
 *   button.ml-2`; ✕ in the nav header: first child `div` of the nav).
 * - The nav lists custom screens of a category other than "Site" as
 *   `div > h4 + ul` inside its scrolling column; the start screen uses its
 *   own category so its entry can be moved to the top with `order`.
 */

import {
  MEDIA_MANAGER_SCREEN_NAME,
  screenHash,
  START_HASH,
  START_SCREEN_NAME,
} from "./routes";

export const SHELL_STYLE_ID = "ilindenche-admin-shell";

/** Width of the always-open sidebar on desktop. */
const NAV_WIDTH = "18rem";

/** Below this width Tina's ☰ toggle is used and the nav lies over the page. */
export const DESKTOP_MIN_WIDTH = 1024;

const WRAPPER = "div.flex.items-stretch.h-dvh.overflow-hidden";
/**
 * Tina's `Nav` markup. It is rendered twice: as the admin sidebar (inside
 * `WRAPPER`) and as the menu of Tina's editing panel, which opens over the
 * page (`div.fixed.left-0.top-0.z-overlay`). The clean-up applies to both.
 */
export const ANY_NAV_SELECTOR = "div.z-30.flex-col.border-r";
/** The admin sidebar only. */
export const NAV_SELECTOR = `${WRAPPER} > ${ANY_NAV_SELECTOR}`;
const NAV = NAV_SELECTOR;
const ANY_NAV = ANY_NAV_SELECTOR;
const PAGE = `${WRAPPER} > div.w-full.relative`;
/**
 * The "Начало" entry: a link in the admin sidebar, a button (with the screen
 * name as its value) in the editing panel's menu.
 */
export const START_ENTRY_SELECTOR = `:is(a[href="${START_HASH}"], button[value="${START_SCREEN_NAME}"])`;
const START_LINK = START_ENTRY_SELECTOR;
/** "Снимки и файлове", the only entry under Tina's "Site" heading here. */
const MEDIA_ENTRY = `:is(a[href="${screenHash(MEDIA_MANAGER_SCREEN_NAME)}"], button[value="${MEDIA_MANAGER_SCREEN_NAME}"])`;
/**
 * The dimmed backdrop of the editing panel's menu (\`div.fixed.inset-0.z-menu\`
 * holds a gradient \`div\` whose click closes the menu).
 */
export const PANEL_MENU_BACKDROP_SELECTOR =
  "div.fixed.inset-0.z-menu > div.bg-gradient-to-br";
/** Width of the opened sidebar below the desktop width. */
const NARROW_NAV_WIDTH = "min(20rem, 85vw)";
const LIST_TABLE = "div.w-full.overflow-x-auto > table.table-auto";
const MEDIA_PREVIEW =
  "div.shrink-0.h-full.flex.flex-col.items-start.overflow-y-auto.border-l";

/** Set on <html> while a "new document" form is open (see index.ts). */
export const NEW_DOCUMENT_ATTRIBUTE = "data-ilindenche-new-document";

export const SHELL_CSS = `
/* ---------- sidebar: open on desktop, never pushes the page ---------- */
@media (min-width: ${DESKTOP_MIN_WIDTH}px) {
  ${NAV} {
    display: flex !important;
    flex: 0 0 ${NAV_WIDTH};
    width: ${NAV_WIDTH};
    max-width: ${NAV_WIDTH} !important;
  }
  ${NAV} > div:first-child > button,
  ${PAGE} div.py-2 > div.flex.items-center.gap-4 > button.ml-2 {
    display: none !important;
  }
  ${PAGE} {
    flex: 1 1 auto;
    min-width: 0;
  }
}
/* Narrow screens: the opened nav lies over the page instead of squeezing
   it (it is closed again after an entry is picked, see nav-narrow.ts). */
@media (max-width: ${DESKTOP_MIN_WIDTH - 0.02}px) {
  ${NAV}:not(.hidden) {
    position: fixed !important;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    width: ${NARROW_NAV_WIDTH};
    max-width: none !important;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
  }
  /* Form fields set z-index 999 (\`div.relative.w-full.px-2.mb-5\`), which
     put them above the opened nav; keep the page's layers to itself. */
  ${PAGE} {
    isolation: isolate;
  }
  /* Dimmed backdrop right of it; a click on it closes the nav
     (nav-narrow.ts: closeOverlayNav). */
  ${NAV}:not(.hidden)::after {
    content: "";
    position: fixed;
    top: 0;
    bottom: 0;
    right: 0;
    left: ${NARROW_NAV_WIDTH};
    background: rgba(17, 24, 39, 0.45);
    cursor: pointer;
  }
}
/* "Начало" first in the nav, without the category heading. */
${ANY_NAV} div:has(> ul ${START_LINK}) {
  order: -1;
  margin-top: 1.5rem;
}
${ANY_NAV} div:has(> ul ${START_LINK}) > h4 {
  display: none;
}
${ANY_NAV} ${START_LINK} {
  font-weight: 600;
}
/* Tina's "Site" heading ("САЙТ") stands over "Снимки и файлове" alone; drop
   it and keep the gap that sets the entry apart from the collections. */
${ANY_NAV} h4:has(+ ul > li ${MEDIA_ENTRY}) {
  display: none;
}
${ANY_NAV} h4 + ul:has(> li ${MEDIA_ENTRY}) {
  margin-top: 2rem;
}
/* Version line and "See latest Releases" (optOutOfUpdateCheck only hides
   the update check itself); "what is a collection" docs link. */
${ANY_NAV} span:has(> a[href^="https://tina.io/whats-new"]),
${ANY_NAV} a[href^="https://tina.io/docs/r/content-modelling-collections"] {
  display: none !important;
}
/* Tina's form status dot (\`FormStatus\`: svg[role=img].w-3.h-3.fill-current)
   is red on an untouched new form because Tina fills in the file name; the
   unsaved-changes guard is the reliable signal there. */
html[${NEW_DOCUMENT_ATTRIBUTE}] svg[role="img"].w-3.h-3.fill-current {
  display: none;
}
/* Name of the start screen that Tina prints above it below 1280px. */
div.xl\\:hidden:has(+ div > [data-ilindenche-start]) {
  display: none;
}

/* ---------- collection lists: keep the row ⋮ menu on screen ----------
   Tina's list table (\`div.w-full.overflow-x-auto > table.table-auto\`) never
   wraps titles and has "Extension" and "Template" columns that are the same
   on every row ("json", the collection name). Counted from the end, a
   document row is [..., extension, template, ⋮]; folder rows (2 cells) and
   the breadcrumb row (1 cell) are left alone by the nth-child guards. */
${LIST_TABLE} :is(th, td):nth-last-child(2):nth-child(n + 3),
${LIST_TABLE} :is(th, td):nth-last-child(3):nth-child(n + 2) {
  display: none;
}
${LIST_TABLE} td .truncate {
  white-space: normal;
  overflow-wrap: anywhere;
}

/* ---------- media library: keep "Insert" on screen ----------
   The preview panel of a selected file (\`ActiveItemPreview\`: a scrolling
   \`div.shrink-0.h-full.flex.flex-col.overflow-y-auto.border-l\`) shows the
   picture at up to 75% of its height, which pushed the Insert / Delete row
   below the fold at 1280x720 (worse for portrait photos). Cap the picture
   and keep the action row pinned to the bottom of the panel. */
${MEDIA_PREVIEW} > div.w-full:has(> img) {
  flex: 0 0 auto;
  max-height: 34vh !important;
}
${MEDIA_PREVIEW} > div.w-full:has(> img) > img {
  max-height: 34vh;
  width: auto;
  object-fit: contain;
}
${MEDIA_PREVIEW} div.shrink-0.w-full.flex.flex-col.justify-end {
  position: sticky;
  bottom: -1rem;
  padding: 0.75rem 0 1rem;
  background: #fff;
  z-index: 1;
}

/* ---------- start screen ---------- */
.ilc-start {
  --ilc-ink: #252336;
  --ilc-text: #433e52;
  --ilc-muted: #716c7f;
  --ilc-line: #e1ddec;
  --ilc-blue: #0574e4;
  --ilc-blue-soft: #dceeff;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 68rem;
  margin: 0 auto;
  padding: 1.5rem 2rem 3rem;
  color: var(--ilc-text);
  font-size: 1rem;
  line-height: 1.5;
}
.ilc-start *, .ilc-start *::before, .ilc-start *::after { box-sizing: border-box; }
.ilc-start h1, .ilc-start h2, .ilc-start h3, .ilc-start p, .ilc-start ul { margin: 0; padding: 0; }
.ilc-start ul { list-style: none; }
.ilc-start a { color: inherit; text-decoration: none; }
.ilc-start a:focus-visible { outline: 3px solid var(--ilc-blue); outline-offset: 2px; }

.ilc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
  margin-bottom: 1.25rem;
}
.ilc-head h1 {
  font-size: 1.75rem;
  line-height: 1.2;
  font-weight: 600;
  color: var(--ilc-ink);
}
.ilc-lead { font-size: 1.0625rem; margin-top: 0.25rem !important; }

.ilc-section-title {
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ilc-muted);
  margin-bottom: 0.625rem !important;
}

.ilc-tasks { display: grid; gap: 0.625rem; }
.ilc-task {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  padding: 0.875rem 1rem;
  background: #fff;
  border: 1px solid var(--ilc-line);
  border-radius: 0.75rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}
.ilc-task-text { flex: 1 1 15rem; min-width: 0; }
.ilc-task h3 { font-size: 1.1875rem; font-weight: 600; color: var(--ilc-ink); line-height: 1.3; }
.ilc-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.625rem;
  background: var(--ilc-blue-soft);
  color: var(--ilc-blue);
}
.ilc-icon svg { width: 1.625rem; height: 1.625rem; }
.ilc-hint { color: var(--ilc-muted); font-size: 0.9375rem; }
.ilc-actions {
  /* Same-width button block on every row, so the buttons line up. */
  display: grid;
  grid-template-columns: minmax(0, 10fr) minmax(0, 12fr);
  gap: 0.5rem;
  width: min(23.5rem, 100%);
}
.ilc-actions > :only-child { grid-column: 1 / -1; }

.ilc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  border: 1px solid var(--ilc-line);
  background: #fff;
  color: var(--ilc-blue) !important;
  transition: background-color 120ms ease-out, border-color 120ms ease-out;
}
.ilc-btn:hover { background: #f6f6f9; border-color: #c9c3da; }
.ilc-btn-primary {
  background: var(--ilc-blue);
  border-color: var(--ilc-blue);
  color: #fff !important;
}
.ilc-btn-primary:hover { background: #0461c0; border-color: #0461c0; }

.ilc-rare { margin-top: 1.75rem; }
.ilc-rare-list { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.ilc-rare-list .ilc-btn { font-weight: 500; color: var(--ilc-text) !important; }

.ilc-help {
  margin-top: 1.75rem;
  padding: 1.25rem 1.5rem;
  border-radius: 0.75rem;
  background: #fff;
  border: 1px solid var(--ilc-line);
}
.ilc-help ul { display: grid; gap: 0.625rem; }
.ilc-help li { padding-left: 1.25rem; position: relative; }
.ilc-help li::before {
  content: "";
  display: block !important;
  position: absolute;
  left: 0.25rem;
  top: 0.6em;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: var(--ilc-blue);
}
.ilc-help strong { color: var(--ilc-ink); font-weight: 600; }
.ilc-help-link {
  display: inline-block;
  margin-top: 0.875rem;
  color: var(--ilc-blue) !important;
  font-weight: 600;
  text-decoration: underline !important;
  text-underline-offset: 3px;
}

@media (max-width: 640px) {
  .ilc-start { padding: 1rem; }
  .ilc-head h1 { font-size: 1.5rem; }
}
`;

/** Adds the shell CSS to the page once. */
export function ensureShellStyles(doc: Document): void {
  if (doc.getElementById(SHELL_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = SHELL_STYLE_ID;
  style.textContent = SHELL_CSS;
  doc.head.appendChild(style);
}
