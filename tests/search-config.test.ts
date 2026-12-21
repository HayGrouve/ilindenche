import { describe, expect, it } from "vitest";
import { getSearchConfig, SEARCH_FLAG } from "../tina/search";

describe("getSearchConfig", () => {
  it("switches search on for tinacms dev and local builds without a token", () => {
    for (const args of [["dev", "--port", "4001"], ["build", "--local"], ["build", "--skip-search-index"]]) {
      const env: Record<string, string | undefined> = {};
      expect(getSearchConfig(env, args, false)).toEqual({
        tina: { indexerToken: undefined, stopwordLanguages: ["bul"] },
      });
      expect(env[SEARCH_FLAG]).toBe("true");
    }
  });

  it("leaves it off for a TinaCloud build without the token, so the build does not fail", () => {
    const env: Record<string, string | undefined> = { TINA_SEARCH_TOKEN: "  " };
    expect(getSearchConfig(env, ["build"], false)).toBeUndefined();
    expect(env[SEARCH_FLAG]).toBe("false");
  });

  it("sends the token to the TinaCloud build only", () => {
    const env: Record<string, string | undefined> = { TINA_SEARCH_TOKEN: "secret" };
    expect(getSearchConfig(env, ["build"], false)?.tina.indexerToken).toBe("secret");
    // The browser bundle only sees the flag the Node run set.
    const browserEnv = { [SEARCH_FLAG]: env[SEARCH_FLAG] };
    expect(getSearchConfig(browserEnv, [], true)).toEqual({
      tina: { indexerToken: undefined, stopwordLanguages: ["bul"] },
    });
    expect(getSearchConfig({}, [], true)).toBeUndefined();
  });
});
