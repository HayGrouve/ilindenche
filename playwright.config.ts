import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * A port nobody uses. Kept in the environment, because every worker reads this
 * file again and must get the same one.
 */
process.env.E2E_PORT ??= execFileSync(process.execPath, [
  "-e",
  `const s = require("node:net").createServer().listen(0, "127.0.0.1", () => {
    process.stdout.write(String(s.address().port));
    s.close();
  });`,
]).toString();
const BASE_URL = `http://127.0.0.1:${process.env.E2E_PORT}`;

/** The id of the build in this folder; no other server has a page under it. */
function readBuildId(): string {
  try {
    return fs.readFileSync(".next/BUILD_ID", "utf8").trim();
  } catch {
    throw new Error("There is no production build. Run `pnpm build` first.");
  }
}

/**
 * Browser checks of the production build: run `pnpm build` first. The pages are
 * the published ones, so a save in the CMS can make a check fail. That shows a
 * real fault, but it must never block publishing: see `AGENTS.md`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // `pnpm start` answers all of them, so more workers only make it slower.
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: BASE_URL,
    locale: "bg-BG",
    timezoneId: "Europe/Sofia",
    // Sections fade in on scroll; axe would measure the contrast halfway.
    contextOptions: { reducedMotion: "reduce" },
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm start --hostname 127.0.0.1 --port ${process.env.E2E_PORT}`,
    // Only this build answers here, so another project's server is never tested.
    url: `${BASE_URL}/_next/static/${readBuildId()}/_buildManifest.js`,
    reuseExistingServer: false,
  },
});
