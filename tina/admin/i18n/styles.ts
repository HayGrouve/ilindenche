/**
 * The media manager's breadcrumb row („Снимки и файлове / events“). Tina's
 * only hook for it is its utility classes; `admin-i18n-upgrade.test.ts`
 * checks they are still in Tina's code.
 */
export const MEDIA_BREADCRUMB = String.raw`div.w-full.flex.items-center.text-\[16px\].text-gray-300`;

/**
 * Layout fixes for Bulgarian text, scoped as tightly as Tina's markup
 * allows. Kept as a string so the module loads anywhere (no DOM at import).
 */
export const BULGARIAN_UI_CSS = `
/* Longer Bulgarian crumbs: one line each, cut with "…" when the file panel
   leaves little room, instead of wrapping onto three lines. Folder names
   are shown as typed ("events", not "Events"). */
/* Its toolbar cell still pushes the buttons onto the next line when there
   is room (min-width stays auto), but never grows past the row. */
div.flex-1:has(> ${MEDIA_BREADCRUMB}) { max-width: 100%; }
${MEDIA_BREADCRUMB} { min-width: 0; }
${MEDIA_BREADCRUMB} > :not(.capitalize) { flex-shrink: 0; }
${MEDIA_BREADCRUMB} > .capitalize {
  text-transform: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
/* The folder you are in gives way first; „Снимки и файлове“ last. */
${MEDIA_BREADCRUMB} > .capitalize:last-child { flex-shrink: 8; }
`;

/** Adds `BULGARIAN_UI_CSS` to the page once. */
export function installBulgarianUiStyles(document: Document): void {
  const id = "bulgarian-ui-styles";
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = BULGARIAN_UI_CSS;
  document.head.append(style);
}
