import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import KontaktiPage from "@/app/kontakti/page";
import HomePage from "@/app/page";
import { Footer } from "@/components/layout/Footer";
import { splitWorkingHours } from "@/components/pages/format-bg";

const site = vi.hoisted(() => ({ workingHours: "" }));

vi.mock("@/lib/content", async () => {
  const { SITE_SETTINGS_FIXTURE } = await import("./fixtures/site-settings");
  return {
    // Saving in the CMS copies the hours to both buildings.
    getSiteSettings: () => ({
      ...SITE_SETTINGS_FIXTURE,
      ...site,
      building1: { ...SITE_SETTINGS_FIXTURE.building1, ...site },
      building2: { ...SITE_SETTINGS_FIXTURE.building2, ...site },
    }),
    getAllGroups: () => [],
    getAllEvents: () => [],
    getRecentWeeklyMenus: () => [],
  };
});

// The pages rely on Next.js for the JSX runtime; vitest compiles their JSX to
// `React.createElement`.
vi.stubGlobal("React", React);

/** The text of the first element that matches, without tags. */
function textOf(Page: React.ComponentType, element: RegExp): string {
  const html = renderToStaticMarkup(React.createElement(Page));
  return (element.exec(html)?.[0] ?? "").replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
}

describe("splitWorkingHours", () => {
  it.each([
    ["07:00 – 19:00 ч. (понеделник – петък)", "07:00 – 19:00 ч.", "понеделник – петък"],
    ["07:30 - 18:30 ч. (понеделник - петък)", "07:30 - 18:30 ч.", "понеделник - петък"],
    [" 7.30—18.30 ч ( понеделник — петък ) ", "7.30—18.30 ч", "понеделник — петък"],
    ["07:00 – 19:00(всеки делничен ден)", "07:00 – 19:00", "всеки делничен ден"],
  ])("splits %j", (text, hours, days) => {
    expect(splitWorkingHours(text)).toEqual({ hours, days });
  });

  it("gives no days when there are none", () => {
    expect(splitWorkingHours("07:00 – 19:00 ч.")).toEqual({ hours: "07:00 – 19:00 ч." });
    expect(splitWorkingHours("07:00 – 19:00 ч. ( )")).toEqual({ hours: "07:00 – 19:00 ч." });
  });

  it.each([
    "Понеделник – Петък: 7:00 – 18:30",
    "07:00 – 19:00 ч. (понеделник – петък), през юли до 18:00 ч.",
    "07:00 – 19:00 ч. (понеделник – четвъртък), 07:00 – 18:00 ч. (петък)",
    "По договаряне (обадете се предварително)",
  ])("keeps %j whole", (text) => {
    expect(splitWorkingHours(text)).toEqual({ hours: text });
  });
});

describe("working hours from the settings", () => {
  const FACTS = /<dl.*?<\/dl>/s;
  const HEADER = /<h1.*?<ul/s;
  const FOOTER_LINE = /<p[^>]*>Работно време.*?<\/p>/s;

  beforeEach(() => {
    site.workingHours = "08:15 – 17:45 ч. (вторник – събота)";
  });

  it("are shown on /, on /kontakti and in the footer", () => {
    expect(textOf(HomePage, FACTS)).toContain(
      "|Работно време|08:15 – 17:45 ч.|вторник – събота|"
    );
    expect(textOf(KontaktiPage, HEADER)).toContain(
      "Работно време: |08:15 – 17:45 ч. (вторник – събота)|"
    );
    expect(textOf(Footer, FOOTER_LINE)).toBe(
      "|Работно време: 08:15 – 17:45 ч. (вторник – събота)|"
    );
  });

  it("are shown whole when staff write them another way", () => {
    site.workingHours = "Ясла до 18:00 ч., Детска градина до 18:30 ч. (без събота)";
    expect(textOf(HomePage, FACTS)).toContain(`|Работно време|${site.workingHours}|`);
    expect(textOf(KontaktiPage, HEADER)).toContain(`|${site.workingHours}|`);
    expect(textOf(Footer, FOOTER_LINE)).toBe(`|Работно време: ${site.workingHours}|`);
  });

  it.each([
    ["/", HomePage],
    ["/kontakti", KontaktiPage],
    ["the footer", Footer],
  ])("are not written in the code of %s", (_name, Page) => {
    const html = renderToStaticMarkup(React.createElement(Page));
    expect(html).not.toMatch(/0?7[:.]00|19[:.]00|понеделник|петък|делнич/i);
  });
});
