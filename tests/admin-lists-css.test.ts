// @vitest-environment happy-dom
/**
 * The sort options the list settings hide, checked on Tina's select as it is
 * rendered (option values are Tina's JSON sort keys).
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("../tina/fields/menu-schedule", () => ({ loadSavedMenus: async () => [] }));

import {
  HIDE_DEFAULT_ORDER_IN_DATED_LISTS_CSS,
  HIDE_UNSORTABLE_CSS,
} from "../tina/admin/lists";

const DEFAULT = JSON.stringify({ order: "asc", name: "" });
const option = (name: string, order = "desc") => JSON.stringify({ name, order });

/** Tina's „Sort by“ select of a list with these top-level fields. */
function sortSelect(fields: string[]): HTMLSelectElement {
  document.body.innerHTML = `<select name="sort">${[DEFAULT, ...fields.flatMap((field) => [option(field, "asc"), option(field)])]
    .map((value) => `<option value='${value}'>${value}</option>`)
    .join("")}</select>`;
  return document.querySelector("select")!;
}

/** Values of the options a CSS rule's selector list hides. */
function hiddenBy(css: string, select: HTMLSelectElement): string[] {
  const selector = css.slice(0, css.lastIndexOf("{")).trim();
  return [...select.querySelectorAll("option")]
    .filter((element) => element.matches(selector))
    .map((element) => element.value);
}

describe("sort options", () => {
  it("hide „Default“ in the dated lists only", () => {
    for (const fields of [["title", "weekStart", "wordPasteHelper"], ["title", "date"], ["title", "category", "publishedDate"]]) {
      expect(hiddenBy(HIDE_DEFAULT_ORDER_IN_DATED_LISTS_CSS, sortSelect(fields)), fields.join()).toEqual([DEFAULT]);
    }
    for (const fields of [["name", "ageUnit"], ["title", "status"], ["title", "updatedAt"]]) {
      expect(hiddenBy(HIDE_DEFAULT_ORDER_IN_DATED_LISTS_CSS, sortSelect(fields)), fields.join()).toEqual([]);
    }
  });

  it("keep the useful fields and „Default“ elsewhere", () => {
    const hidden = hiddenBy(HIDE_UNSORTABLE_CSS, sortSelect(["title", "wordPasteHelper"]));
    expect(hidden).toEqual([option("wordPasteHelper", "asc"), option("wordPasteHelper")]);
  });
});
