import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EkipPage from "@/app/ekip/page";
import KontaktiPage from "@/app/kontakti/page";
import HomePage from "@/app/page";

vi.mock("@/lib/content", async () => {
  const { SITE_SETTINGS_FIXTURE } = await import("./fixtures/site-settings");
  return {
    getSiteSettings: () => SITE_SETTINGS_FIXTURE,
    getAllGroups: () => [],
    getAllEvents: () => [],
    getRecentWeeklyMenus: () => [],
  };
});

// The pages rely on Next.js for the JSX runtime; vitest compiles their JSX to
// `React.createElement`.
vi.stubGlobal("React", React);

const VOID_TAGS = new Set(["br", "hr", "img", "input", "link", "meta", "source"]);

/**
 * Elements a screen reader does not accept inside a `<dl>`: it may hold dt, dd
 * and div groups, and a group only dt and dd (WCAG 1.3.1).
 */
function findDlProblems(html: string): string[] {
  const problems: string[] = [];
  const open: string[] = [];
  for (const [, close, tag, selfClose] of html.matchAll(
    /<(\/?)([a-z][a-z0-9]*)[^>]*?(\/?)>/gi
  )) {
    if (close) {
      open.pop();
      continue;
    }
    const parent = open.at(-1);
    const isGroup = parent === "div" && open.at(-2) === "dl";
    const isTerm = tag === "dt" || tag === "dd";
    if (parent === "dl" ? !isTerm && tag !== "div" : isGroup !== isTerm) {
      problems.push(`${open.slice(-2).join(" > ")} > ${tag}`);
    }
    if (!selfClose && !VOID_TAGS.has(tag)) {
      open.push(tag);
    }
  }
  return problems;
}

describe("definition lists", () => {
  it("reports an icon or a wrapper inside a group", () => {
    expect(
      findDlProblems("<dl><div><span></span><div><dt>а</dt><dd>б</dd></div></div></dl>")
    ).toEqual([
      "dl > div > span",
      "dl > div > div",
      "div > div > dt",
      "div > div > dd",
    ]);
    expect(
      findDlProblems("<dl><dt>а</dt><dd><p>б</p></dd><div><dt>в</dt><dd>г</dd></div></dl>")
    ).toEqual([]);
  });

  it.each([
    ["/", HomePage],
    ["/kontakti", KontaktiPage],
    ["/ekip", EkipPage],
  ])("hold only terms and values on %s", (_path, Page) => {
    const html = renderToStaticMarkup(React.createElement(Page));
    expect(html).toContain("<dl");
    expect(findDlProblems(html)).toEqual([]);
  });
});
