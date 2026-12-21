import { describe, expect, it } from "vitest";
import {
  ANNOUNCEMENT_WITHOUT_TEXT_MESSAGE,
  EMPTY_MENU_MESSAGE,
  findSaveProblems,
  isEmptyMenu,
} from "../tina/fields/save-checks";
import { DOCUMENT_CONTENT_MESSAGE } from "../tina/fields/document-content";

const WEEK = { weekStart: "2026-12-28", weekEnd: "2027-01-01", weekLabel: "28.12 – 01.01.2027" };

describe("isEmptyMenu", () => {
  it("refuses a menu with no days and no PDF", () => {
    expect(isEmptyMenu(WEEK)).toBe(true);
    expect(findSaveProblems("menu", WEEK)).toEqual([EMPTY_MENU_MESSAGE]);
  });

  it("refuses days that have nothing in them", () => {
    expect(
      isEmptyMenu({
        ...WEEK,
        days: [
          { dayKey: "mon", date: "28.12", breakfast: { text: " ", allergens: ["milk"] } },
          { dayKey: "tue", date: "29.12" },
        ],
      })
    ).toBe(true);
  });

  it("accepts one dish, a 10:00 snack, a closed day or a PDF", () => {
    expect(isEmptyMenu({ ...WEEK, days: [{ lunchSecond: { text: "Мусака" } }] })).toBe(false);
    expect(isEmptyMenu({ ...WEEK, days: [{ breakfast: { snack10: "Ябълка" } }] })).toBe(false);
    expect(isEmptyMenu({ ...WEEK, days: [{ closedNote: "Неучебен ден – Коледа" }] })).toBe(false);
    expect(isEmptyMenu({ ...WEEK, pdfNursery: "https://media.example.bg/menus/y.pdf" })).toBe(false);
    expect(findSaveProblems("menu", { ...WEEK, pdfKindergarten: "/a.pdf" })).toEqual([]);
  });
});

describe("findSaveProblems", () => {
  it("needs text in an announcement that is switched on", () => {
    expect(findSaveProblems("announcement", { active: true, message: "  " })).toEqual([
      ANNOUNCEMENT_WITHOUT_TEXT_MESSAGE,
    ]);
    expect(findSaveProblems("announcement", { active: false, message: "" })).toEqual([]);
    expect(findSaveProblems("announcement", { active: true, message: "Затворено" })).toEqual([]);
  });

  it("needs a document's file, address or explanation", () => {
    expect(findSaveProblems("officialDocument", { title: "Отчет" })).toEqual([
      DOCUMENT_CONTENT_MESSAGE,
    ]);
    expect(findSaveProblems("officialDocument", { file: "/a.pdf" })).toEqual([]);
  });

  it("has nothing to add for other collections", () => {
    expect(findSaveProblems("album", {})).toEqual([]);
  });
});
