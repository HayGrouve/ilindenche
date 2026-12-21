/** Set by the Node run of `tina/config.ts` for the editor's browser bundle. */
export const SEARCH_FLAG = "TINA_PUBLIC_SEARCH_ENABLED";

type Env = Record<string, string | undefined>;

/**
 * Whether the lists get a search box. `tinacms dev` indexes the files itself
 * and `tinacms build --local` skips indexing. A TinaCloud build sends the
 * index to TinaCloud and fails without `TINA_SEARCH_TOKEN`, so there search
 * is only switched on when the token is set; without it the lists show
 * Tina's „not configured“ note instead of failing the deploy.
 *
 * The config runs twice: in Node, where the CLI sees every variable, and in
 * the editor's browser bundle, which only sees `TINA_PUBLIC_*` ones. The Node
 * run records its decision in `SEARCH_FLAG` (Tina copies it into the
 * bundle), so both agree and the token never reaches the browser.
 */
export function decideSearch(
  env: Env,
  args: readonly string[],
  inBrowser: boolean
): boolean {
  if (inBrowser) return env[SEARCH_FLAG] === "true";
  const indexesLocally =
    args.includes("dev") ||
    args.includes("--local") ||
    args.includes("--skip-search-index");
  const enabled = Boolean(env.TINA_SEARCH_TOKEN?.trim()) || indexesLocally;
  env[SEARCH_FLAG] = String(enabled);
  return enabled;
}

/** Tina's `search` option with Bulgarian stop words, or undefined. */
export function getSearchConfig(
  env: Env = process.env,
  // No `process` in the browser bundle, only the `process.env` Tina fills in.
  args: readonly string[] = typeof process !== "undefined" &&
  Array.isArray(process.argv)
    ? process.argv.slice(2)
    : [],
  inBrowser = typeof window !== "undefined"
) {
  if (!decideSearch(env, args, inBrowser)) return undefined;
  return {
    tina: {
      indexerToken: env.TINA_SEARCH_TOKEN?.trim() || undefined,
      stopwordLanguages: ["bul"],
    },
  };
}
