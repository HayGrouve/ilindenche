import {
  cloudConfigsToRemove,
  screensToRemove,
  tinaCloudUsersUrl,
} from "./nav-cleanup";
import { START_SCREEN_NAME } from "./routes";

interface PluginLike {
  __type: string;
  name: string;
  [key: string]: unknown;
}

/** The part of `cms.plugins` the shell uses. */
export interface PluginsLike {
  getType(type: string): { all(): PluginLike[] };
  add(plugin: PluginLike): void;
  remove(plugin: PluginLike): void;
}

export interface ShellPluginState {
  /** First TinaCloud users address seen; survives later runs. */
  usersUrl?: string;
}

/**
 * Removes Tina's noisy sidebar entries and adds the start screen. Safe to run
 * any number of times (`cmsCallback` runs twice under React StrictMode): the
 * users address is kept in `state` from the first run that saw it, and the
 * start screen is added only once per CMS.
 */
export function installShellPlugins(
  plugins: PluginsLike,
  startScreen: Omit<PluginLike, "__type" | "name">,
  state: ShellPluginState
): void {
  const cloudConfigs = plugins.getType("cloud-config").all();
  state.usersUrl ??= tinaCloudUsersUrl(cloudConfigs);
  for (const plugin of cloudConfigsToRemove(cloudConfigs)) plugins.remove(plugin);
  for (const plugin of screensToRemove(plugins.getType("screen").all())) {
    plugins.remove(plugin);
  }
  const hasStart = plugins
    .getType("screen")
    .all()
    .some((screen) => screen.name === START_SCREEN_NAME);
  if (!hasStart) {
    plugins.add({ ...startScreen, __type: "screen", name: START_SCREEN_NAME });
  }
}
