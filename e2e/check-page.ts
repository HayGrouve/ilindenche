import AxeBuilder from "@axe-core/playwright";
import { test as base, type Page } from "@playwright/test";

/** A grey photo, 4 by 3, in place of everything in the photo storage. */
const PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="#8a8"/></svg>`;

const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

/**
 * Everything the page did wrong since it was opened: errors in the console,
 * exceptions, and requests that failed or left this computer.
 */
export class PageLog {
  readonly problems: string[] = [];

  constructor(private readonly page: Page) {}

  async start(baseURL: string): Promise<void> {
    const own = new URL(baseURL).origin;
    const { page } = this;
    await page.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === own) return route.continue();
      // Checks must not depend on the photo storage, nor spend its traffic.
      if (/(^|\.)(ilindenche\.net|r2\.dev)$/.test(url.hostname)) {
        return request.resourceType() === "image"
          ? route.fulfill({ contentType: "image/svg+xml", body: PHOTO })
          : route.abort();
      }
      this.problems.push(`asks another site: ${request.url()}`);
      return route.abort();
    });
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      // The page itself may answer 404 on purpose; its status is checked apart.
      if (message.location().url === page.url()) {
        if (message.text().startsWith("Failed to load resource")) return;
      }
      this.problems.push(`console: ${message.text()}`);
    });
    page.on("pageerror", (error) => {
      this.problems.push(`exception: ${error.message}`);
    });
    page.on("response", (response) => {
      if (response.status() < 400 || response.request().isNavigationRequest()) return;
      this.problems.push(`${response.status()}: ${response.url()}`);
    });
  }
}

/** Faults of the page as it is now: accessibility and sideways scrolling. */
export async function findFaults(
  page: Page,
  { exceptRules = [] as string[] } = {}
): Promise<string[]> {
  const faults: string[] = [];
  const { violations } = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .disableRules(exceptRules)
    .analyze();
  for (const { id, impact, nodes } of violations) {
    const where = nodes.slice(0, 3).map(({ target }) => target.join(" "));
    faults.push(`axe ${id} (${impact}), ${nodes.length}x: ${where.join(" | ")}`);
  }
  const [content, window] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  if (content > window) {
    faults.push(`scrolls sideways: ${content} px in a ${window} px window`);
  }
  return faults;
}

/** Scrolls to the end, so that lazy photos and late sections are there. */
export async function scrollThrough(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await frame();
    }
    window.scrollTo(0, 0);
    await frame();
  });
  await page.waitForLoadState("networkidle");
}

export const test = base.extend<{ log: PageLog }>({
  // `auto`: no test can forget to watch the page.
  log: [
    async ({ page, baseURL }, use) => {
      const log = new PageLog(page);
      await log.start(baseURL!);
      await use(log);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
