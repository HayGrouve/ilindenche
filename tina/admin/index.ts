import type { TinaCMS } from "tinacms";
import { installStrayFileDropGuard } from "../fields/bulk-photos/stray-drop-guard";
import { installBulgarianUi } from "./i18n";
import { installListSettings } from "./lists";
import { installAdminShell } from "./shell";

/**
 * Runs once when the editor (/admin) starts in the browser: the Bulgarian
 * start screen and navigation (`shell/`), Bulgarian text for Tina's own
 * buttons and menus (`i18n/`), list order and row actions (`lists/`), and a
 * guard so a file dropped outside a drop area doesn't replace the editor.
 */
export function setupAdmin(cms: TinaCMS): TinaCMS {
  if (typeof window === "undefined") return cms;
  installAdminShell(cms);
  installBulgarianUi();
  installListSettings(cms);
  installStrayFileDropGuard(window);
  return cms;
}
