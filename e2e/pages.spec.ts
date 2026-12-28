import type { Page } from "@playwright/test";
import { expect, findFaults, scrollThrough, test } from "./check-page";

/** One page of each layout. The rest reuse these. */
const PAGES = [
  "/",
  "/sedmichno-menyu",
  "/dokumenti",
  "/dokumenti/administrativni",
  "/sabitiya",
  "/galeriya",
  "/proekti",
  "/ekip",
  "/kontakti",
  "/politika-za-lichni-danni",
  "/deklaratsiya-za-dostapnost",
  "/karta-na-sayta",
  "/za-nas/koi-sme-nie",
  "/za-roditelite/priem",
  "/za-roditelite/praznichen-kalendar",
  "/za-roditelite/roditelski-sreshti",
];

/** Lists whose newest entry is checked too, whatever staff have published. */
const LISTS = ["/sabitiya", "/proekti", "/ekip", "/galeriya"];

async function check(page: Page, log: { problems: string[] }): Promise<void> {
  await scrollThrough(page);
  expect([...(await findFaults(page)), ...log.problems]).toEqual([]);
}

/** Opens the first entry of a list, or skips the test when the list is empty. */
async function openFirstEntry(page: Page, list: string): Promise<void> {
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const entry = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, url]) => new URL(url).pathname)
    .find((path) => path.startsWith(`${list}/`));
  test.skip(!entry, `Nothing is published in ${list}.`);
  expect((await page.goto(entry!))?.status()).toBe(200);
}

for (const path of PAGES) {
  test(`${path} has no faults`, async ({ page, log }) => {
    expect((await page.goto(path))?.status()).toBe(200);
    await check(page, log);
  });
}

for (const list of LISTS) {
  test(`an entry of ${list} has no faults`, async ({ page, log }) => {
    await openFirstEntry(page, list);
    await check(page, log);
  });
}

test("the page for a wrong address has no faults", async ({ page, log }) => {
  expect((await page.goto("/nyama-takava-stranitsa"))?.status()).toBe(404);
  await check(page, log);
});

test("the open menu has no faults", async ({ page, log }, { project }) => {
  await page.goto("/");
  if (project.name === "phone") {
    await page.getByRole("button", { name: "Отворете менюто за навигация" }).click();
    await expect(page.getByRole("navigation", { name: "Мобилна навигация" })).toBeVisible();
  } else {
    const button = page
      .getByRole("navigation", { name: "Основна навигация" })
      .getByRole("button")
      .first();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
  }
  expect([...(await findFaults(page)), ...log.problems]).toEqual([]);
});

test("the open photo viewer has no faults", async ({ page, log }) => {
  await openFirstEntry(page, "/sabitiya");
  const photo = page.getByRole("button", { name: /^Отворете снимка 1 / });
  test.skip((await photo.count()) === 0, "The event has no photos.");
  await photo.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();

  // The strip of photos takes no focus, which axe reports. It needs none: the
  // arrow keys work in the whole viewer, and there are two buttons.
  const counter = viewer.getByText(/^Снимка \d+ от \d+$/);
  if (await counter.isVisible()) {
    await page.keyboard.press("ArrowRight");
    await expect(counter).toHaveText(/^Снимка 2 от/);
  }
  const faults = await findFaults(page, {
    exceptRules: ["scrollable-region-focusable"],
  });
  expect([...faults, ...log.problems]).toEqual([]);
});
