/**
 * Hash routes of the TinaCMS 3.15 admin (`/admin/index.html#/...`).
 *
 * They mirror the route table in `tinacms/dist/index.js` (the `<Routes>` of
 * the admin app and the links its list page builds). `tests/admin-shell-
 * tina-contract.test.ts` fails when an upgrade changes them.
 */

/** Screen name of the start screen; Tina turns it into `#/screens/nachalo`. */
export const START_SCREEN_NAME = "nachalo";

/** Name of Tina's built-in media library screen. */
export const MEDIA_MANAGER_SCREEN_NAME = "Media Manager";

/**
 * Same as Tina's internal `slugify`, which turns a screen name into its
 * route. Anything outside `[A-Za-z0-9_]`, spaces and dashes is dropped, so a
 * Cyrillic name would give an empty (broken) route.
 */
export function tinaScreenSlug(name: string): string {
  return name
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "_")
    .replace(/^-+|-+$/g, "");
}

export function screenHash(screenName: string): string {
  return `#/screens/${tinaScreenSlug(screenName)}`;
}

export const START_HASH = screenHash(START_SCREEN_NAME);

export function collectionListHash(collection: string): string {
  return `#/collections/${encodeURIComponent(collection)}/~`;
}

export function collectionNewHash(collection: string): string {
  return `#/collections/new/${encodeURIComponent(collection)}`;
}

/**
 * Edit screen of one document. `relativePath` is the path inside the
 * collection folder, with or without the extension (`banner.json`,
 * `banner`, `sub/folder/doc.mdx`).
 */
export function documentEditHash(
  collection: string,
  relativePath: string
): string {
  const withoutExtension = relativePath.replace(/\.[^./]+$/, "");
  const segments = withoutExtension
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent);
  return `#/collections/edit/${encodeURIComponent(collection)}/${segments.join("/")}`;
}

/** The route part of a hash: `#/collections/x/~?a=1` → `/collections/x/~`. */
export function hashPath(hash: string): string {
  const withoutMark = hash.startsWith("#") ? hash.slice(1) : hash;
  const path = withoutMark.split("?")[0] ?? "";
  if (path === "") return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

/** True for Tina's English dashboard (`#/` or no hash at all). */
export function isDashboardHash(hash: string): boolean {
  return hashPath(hash) === "/";
}

/**
 * Route part of a URL given to `history.pushState`, or null for none. An
 * empty string means "this URL" there (react-router passes it), whereas
 * `new URL("", base)` would drop the hash.
 */
export function hashPathOfUrl(
  url: string | URL | null | undefined,
  base: string
): string | null {
  if (url === null || url === undefined) return null;
  try {
    const resolved = url === "" ? new URL(base) : new URL(String(url), base);
    return hashPath(resolved.hash);
  } catch {
    return null;
  }
}

/** Tina's "new document" and "duplicate" forms. */
export function isNewDocumentPath(path: string | null): boolean {
  return (
    path !== null &&
    (path.startsWith("/collections/new/") ||
      path.startsWith("/collections/duplicate/"))
  );
}
