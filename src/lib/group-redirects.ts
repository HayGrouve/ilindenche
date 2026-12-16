import fs from "node:fs";
import path from "node:path";

const GROUP_PATH_RE = /^\/ekip\/([a-z0-9-]+)$/;

/** Slugs of the existing Групи, or `undefined` when the folder is unreadable. */
export function readGroupSlugs(
  root: string = process.cwd()
): Set<string> | undefined {
  try {
    return new Set(
      fs
        .readdirSync(path.join(root, "content", "groups"))
        .filter((name) => name.endsWith(".json"))
        .map((name) => name.slice(0, -".json".length))
    );
  } catch {
    // Git keeps no empty folders: without any Група the folder itself is gone.
    return fs.existsSync(path.join(root, "content")) ? new Set() : undefined;
  }
}

/**
 * Staff may delete a closed Група; its address from the old site then leads to
 * /ekip instead of a missing page. Only for `next.config.ts`: it reads files,
 * so it stays out of `redirects.ts`, which the middleware also loads.
 */
export function redirectMissingGroupsToTeam<T extends { destination: string }>(
  redirects: readonly T[],
  groupSlugs: ReadonlySet<string> | undefined
): T[] {
  return redirects.map((redirect) => {
    const slug = GROUP_PATH_RE.exec(redirect.destination)?.[1];
    return slug && groupSlugs && !groupSlugs.has(slug)
      ? { ...redirect, destination: "/ekip" }
      : redirect;
  });
}
