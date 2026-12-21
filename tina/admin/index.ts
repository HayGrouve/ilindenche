import type { TinaCMS } from "tinacms";
import { installBulgarianUi } from "./i18n";
import { installListSettings } from "./lists";
import { installAdminShell } from "./shell";

/**
 * Runs once when the editor (/admin) starts in the browser: the Bulgarian
 * start screen and navigation (`shell/`), Bulgarian text for Tina's own
 * buttons and menus (`i18n/`), and list order and row actions (`lists/`).
 */
export function setupAdmin(cms: TinaCMS): TinaCMS {
  if (typeof window === "undefined") return cms;
  installAdminShell(cms);
  installBulgarianUi();
  installListSettings(cms);
  return cms;
}
