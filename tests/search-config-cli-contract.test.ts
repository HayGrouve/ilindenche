/**
 * tina/search/index.ts records its decision in `TINA_PUBLIC_SEARCH_ENABLED`
 * while the CLI runs tina/config.ts in Node, so the editor's browser bundle
 * agrees on the search box, and sets `indexerToken` from TINA_SEARCH_TOKEN.
 * That relies on the installed @tinacms/cli: it must load the config before
 * it copies the public variables into the bundle, and it must strip the
 * token from the schema it writes. This test fails when an upgrade changes
 * either.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SEARCH_FLAG } from "../tina/search";

const cli = fs.readFileSync(
  path.resolve(__dirname, "../node_modules/@tinacms/cli/dist/index.js"),
  "utf8"
);

function indexAfter(snippet: string, from = 0): number {
  const index = cli.indexOf(snippet, from);
  expect(index, `@tinacms/cli no longer contains: ${snippet}`).toBeGreaterThanOrEqual(0);
  return index;
}

describe("@tinacms/cli and the search flag", () => {
  it("copies TINA_PUBLIC_* variables into the editor's bundle", () => {
    expect(SEARCH_FLAG.startsWith("TINA_PUBLIC_")).toBe(true);
    indexAfter('key.startsWith("TINA_PUBLIC_")');
    indexAfter('"process.env": JSON.stringify(publicEnv)');
  });

  it("reads the variables only when it builds the bundle, after loading tina/config.ts", () => {
    // Read at call time, not when the CLI module loads.
    expect(cli).toMatch(
      /var createConfig = async \(\{[^)]*\}\) => \{\s*const publicEnv = filterPublicEnv\(\);/
    );
    // processConfig runs tina/config.ts (loadConfigFile).
    const processConfig = indexAfter("async processConfig() {");
    expect(cli.indexOf("await this.loadConfigFile(", processConfig)).toBeGreaterThan(
      processConfig
    );

    // `tinacms dev`: the config is processed in setup(), before the server.
    const dev = indexAfter("var DevCommand = class");
    const devSetup = indexAfter("await configManager.processConfig();", dev);
    const devFirstSetup = indexAfter("await setup({", devSetup);
    expect(indexAfter("await createDevServer(", devFirstSetup)).toBeGreaterThan(devFirstSetup);

    // `tinacms build`: processed before the production bundle is built.
    const build = indexAfter("var BuildCommand = class");
    const buildProcess = indexAfter("await configManager.processConfig();", build);
    expect(indexAfter("await buildProductionSpa(", buildProcess)).toBeGreaterThan(buildProcess);
  });

  it("strips indexerToken from the schema it writes", () => {
    const strip = indexAfter("function stripSearchTokenFromConfig(");
    expect(cli.indexOf("const { indexerToken, ...safeSearchConfig } = tina;", strip)).toBeGreaterThan(
      strip
    );
    expect(cli).toMatch(
      /this\.tinaSchema\.schema\.config = stripSearchTokenFromConfig\(\s*this\.tinaSchema\.schema\.config\s*\);\s*await this\.writeConfigFile\(\s*"_schema\.json"/
    );
  });
});
