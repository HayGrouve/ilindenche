import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3252);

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
    baseURL: `http://localhost:${PORT}`,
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
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: false,
  },
});
