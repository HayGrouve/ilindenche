import { observeUiText, type UiTranslator } from "./dom";
import { installBulgarianUiStyles } from "./styles";

let translator: UiTranslator | null = null;

/**
 * Translates Tina's own interface text (buttons, menus, dialogs, messages,
 * the date picker) to Bulgarian, in the browser, for as long as the editor
 * is open. Safe to call more than once. The editor's content is never
 * changed: see `dom.ts` for what is skipped and `dictionary.ts` for the
 * words.
 */
export function installBulgarianUi(): void {
  if (translator || typeof document === "undefined") return;
  // Bulgarian spell-checking in text fields, and Bulgarian screen-reader voice.
  document.documentElement.lang = "bg";
  const start = () => {
    installBulgarianUiStyles(document);
    translator ??= observeUiText(document.body);
  };
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
}
