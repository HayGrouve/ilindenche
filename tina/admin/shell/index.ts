import { createElement } from "react";
import { HouseIcon } from "@phosphor-icons/react";
import type { TinaCMS } from "tinacms";
import {
  installShellPlugins,
  type PluginsLike,
  type ShellPluginState,
} from "./plugins";
import { watchAndRelabel } from "./relabel";
import {
  hashPathOfUrl,
  isNewDocumentPath,
  START_HASH,
  START_SCREEN_NAME,
} from "./routes";
import { StartScreen } from "./start-screen";
import {
  closeNavAfterPick,
  closeOverlayNav,
  guardLogout,
  routeStartEntry,
} from "./nav-narrow";
import {
  ANY_NAV_SELECTOR,
  DESKTOP_MIN_WIDTH,
  ensureShellStyles,
  NAV_SELECTOR,
  NEW_DOCUMENT_ATTRIBUTE,
  PANEL_MENU_BACKDROP_SELECTOR,
} from "./styles";
import {
  anyFormHasUnsavedChanges,
  installHistoryGuard,
  type TinaFormLike,
} from "./unsaved-changes";

export const ADMIN_TITLE = "Редактор — ДГ № 52 „Илинденче“";
export const START_SCREEN_LABEL = "Начало";

/** The page-wide parts (history guard, observers, CSS) are installed once. */
let pageInstalled = false;
/** Latest CMS instance, read by the page-wide parts. */
let currentCms: TinaCMS | undefined;
/**
 * Kept across runs: `cmsCallback` can run more than once (React StrictMode in
 * dev), and by the second run Tina's "User Management" entry, which the
 * TinaCloud users link is read from, has already been removed.
 */
const pluginState: ShellPluginState = {};

/** Reads the users link at render time, so a later-found one still shows. */
function StartScreenPlugin() {
  return createElement(StartScreen, { usersUrl: pluginState.usersUrl });
}

/**
 * Start screen, sidebar and navigation for the editor. Called from
 * `cmsCallback`, i.e. once Tina's own plugins exist. Safe to call again.
 */
export function installAdminShell(cms: TinaCMS): void {
  if (typeof window === "undefined") return;
  currentCms = cms;

  installShellPlugins(
    cms.plugins as unknown as PluginsLike,
    {
      Component: StartScreenPlugin,
      Icon: HouseIcon,
      layout: "fullscreen",
      // Own category, so CSS can lift the entry to the top of the sidebar.
      navCategory: "Dashboard",
    },
    pluginState
  );

  if (pageInstalled) return;
  pageInstalled = true;

  document.title = ADMIN_TITLE;
  ensureShellStyles(document);
  watchAndRelabel(document, START_SCREEN_NAME, START_SCREEN_LABEL);
  closeNavAfterPick(document, window, {
    navSelector: NAV_SELECTOR,
    desktopMinWidth: DESKTOP_MIN_WIDTH,
  });
  routeStartEntry(document, window, {
    navSelector: ANY_NAV_SELECTOR,
    buttonSelector: `button[value="${START_SCREEN_NAME}"]`,
    startHash: START_HASH,
  });
  closeOverlayNav(document, window, {
    navSelector: NAV_SELECTOR,
    desktopMinWidth: DESKTOP_MIN_WIDTH,
    panelMenuBackdropSelector: PANEL_MENU_BACKDROP_SELECTOR,
  });

  const guard = installHistoryGuard(window, {
    hasUnsavedChanges: () => {
      const forms = (
        currentCms as unknown as
          | { state?: { forms?: { tinaForm?: TinaFormLike }[] } }
          | undefined
      )?.state?.forms;
      return anyFormHasUnsavedChanges(forms);
    },
    confirmLeave: (message) => window.confirm(message),
    rewriteUrl: toStartScreen,
    onNavigated: markNewDocumentRoute,
  });
  guardLogout(document, {
    navSelector: ANY_NAV_SELECTOR,
    confirmLeavingPage: guard.confirmLeavingPage,
  });
  markNewDocumentRoute(window.location.href);

  // Tina opens its English dashboard (`#/`); show the start screen instead,
  // also when the router is already on the page.
  const here = window.location.href;
  const target = toStartScreen(here);
  if (target !== here && typeof target === "string") {
    window.history.replaceState(window.history.state, "", target);
    window.dispatchEvent(
      new PopStateEvent("popstate", { state: window.history.state })
    );
  }
}

/**
 * Marks <html> while a "new document" form is open: Tina's red "unsaved
 * changes" dot is lit there from the start (it counts the file name it fills
 * in), which contradicts the guard; styles.ts hides it on those forms.
 */
function markNewDocumentRoute(href: string): void {
  document.documentElement.toggleAttribute(
    NEW_DOCUMENT_ATTRIBUTE,
    isNewDocumentPath(hashPathOfUrl(href, href))
  );
}

/** Sends Tina's dashboard route to the start screen; other URLs unchanged. */
function toStartScreen<T extends string | URL | null | undefined>(
  url: T
): T | string {
  if (url === null || url === undefined) return url;
  const base = window.location.href;
  if (hashPathOfUrl(url, base) !== "/") return url;
  const parsed = new URL(String(url), base);
  if (parsed.origin !== window.location.origin) return url;
  if (parsed.pathname !== window.location.pathname) return url;
  parsed.hash = START_HASH;
  return parsed.href;
}
