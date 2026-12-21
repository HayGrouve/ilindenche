import type { TinaCMS } from "tinacms";
import { installBulgarianUi } from "./i18n";
import { installAdminShell } from "./shell";

/**
 * Runs once when the editor (/admin) starts in the browser: the Bulgarian
 * start screen and navigation (`shell/`) and Bulgarian text for Tina's own
 * buttons and menus (`i18n/`).
 */
export function setupAdmin(cms: TinaCMS): TinaCMS {
  if (typeof window === "undefined") return cms;
  installAdminShell(cms);
  installBulgarianUi();
  return cms;
}
