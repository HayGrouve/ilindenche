/**
 * Entries Tina adds to its sidebar that the kindergarten staff should not
 * see. Tina registers them in the `TinaCMS` constructor
 * (`tinacms/dist/index.js`, "MediaUsageDashboardScreenPlugin" and the
 * `createCloudConfig(...)` calls), i.e. before `cmsCallback` runs, so they can
 * be removed from there.
 */

interface NamedPlugin {
  name: string;
}

interface CloudConfigLike extends NamedPlugin {
  link?: { href?: string };
}

/**
 * "Media Usage" counts every file as unused (the content stores
 * media.ilindenche.net URLs, the store lists r2.dev ones) and invites
 * deleting photos that are on the site.
 */
export const HIDDEN_SCREENS = ["Media Usage"] as const;

/** TinaCloud links in the "Cloud" section; all English and technical. */
export const HIDDEN_CLOUD_CONFIGS = [
  "Project Config",
  "User Management",
  "Support",
  "Setup Cloud",
] as const;

export function screensToRemove<T extends NamedPlugin>(screens: readonly T[]): T[] {
  return screens.filter((screen) =>
    (HIDDEN_SCREENS as readonly string[]).includes(screen.name)
  );
}

export function cloudConfigsToRemove<T extends NamedPlugin>(
  configs: readonly T[]
): T[] {
  return configs.filter((config) =>
    (HIDDEN_CLOUD_CONFIGS as readonly string[]).includes(config.name)
  );
}

/**
 * TinaCloud page where the owner invites or removes editors. Taken from
 * Tina's own "User Management" entry (it knows the project id) before that
 * entry is hidden; undefined when Tina runs without TinaCloud (local dev).
 */
export function tinaCloudUsersUrl(
  configs: readonly CloudConfigLike[]
): string | undefined {
  const href = configs.find((config) => config.name === "User Management")
    ?.link?.href;
  return typeof href === "string" && /^https:\/\/app\.tina\.io\//.test(href)
    ? href
    : undefined;
}
