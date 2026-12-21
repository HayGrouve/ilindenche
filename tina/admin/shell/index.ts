import { createElement } from "react";
import { HouseIcon } from "@phosphor-icons/react";
import type { TinaCMS } from "tinacms";
import {
  cloudConfigsToRemove,
  screensToRemove,
  tinaCloudUsersUrl,
} from "./nav-cleanup";
import { watchAndRelabel } from "./relabel";
import { hashPathOfUrl, START_HASH, START_SCREEN_NAME } from "./routes";
import { StartScreen } from "./start-screen";
import { ensureShellStyles } from "./styles";
import {
  anyFormHasUnsavedChanges,
  installHistoryGuard,
  type TinaFormLike,
} from "./unsaved-changes";

export const ADMIN_TITLE = "Редактор — ДГ № 52 „Илинденче“";
export const START_SCREEN_LABEL = "Начало";

/** The page-wide parts (history guard, observers) are installed once. */
let pageInstalled = false;
/** Latest CMS instance, read by the page-wide parts. */
let currentCms: TinaCMS | undefined;

/**
 * Start screen, sidebar and navigation for the editor. Called from
 * `cmsCallback`, i.e. once Tina's own plugins exist.
 */
export function installAdminShell(cms: TinaCMS): void {
  if (typeof window === "undefined") return;
  currentCms = cms;

  const cloudConfigs = cms.plugins.getType("cloud-config").all();
  const usersUrl = tinaCloudUsersUrl(cloudConfigs);
  for (const plugin of cloudConfigsToRemove(cloudConfigs)) {
    cms.plugins.remove(plugin);
  }
  for (const plugin of screensToRemove(cms.plugins.getType("screen").all())) {
    cms.plugins.remove(plugin);
  }

  const StartScreenPlugin = () => createElement(StartScreen, { usersUrl });
  cms.plugins.add({
    __type: "screen",
    name: START_SCREEN_NAME,
    Component: StartScreenPlugin,
    Icon: HouseIcon,
    layout: "fullscreen",
    // Own category, so CSS can lift the entry to the top of the sidebar.
    navCategory: "Dashboard",
  });

  if (pageInstalled) return;
  pageInstalled = true;

  document.documentElement.lang = "bg";
  document.title = ADMIN_TITLE;
  ensureShellStyles(document);
  watchAndRelabel(document, START_SCREEN_NAME, START_SCREEN_LABEL);

  installHistoryGuard(window, {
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
  });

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
