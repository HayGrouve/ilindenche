import { describe, expect, it } from "vitest";
import {
  createSaveWatcher,
  describeMenuSchedule,
  findMenuWeekProblem,
  findStalePdfProblems,
  getRememberedSavedMenus,
  loadSavedMenus,
  type SavedMenu,
} from "../tina/fields/menu-schedule";

const saved = (weekStart: string, slug = weekStart): SavedMenu => ({
  slug,
  weekStart,
});
const THURSDAY = "2026-12-17";
const MENUS = [saved("2026-12-07"), saved("2026-12-14")];

describe("findMenuWeekProblem", () => {
  it("lets a new week and an edit of the same week through", () => {
    expect(findMenuWeekProblem({ weekStart: "2026-12-21" }, MENUS)).toBeUndefined();
    expect(
      findMenuWeekProblem(
        {
          slug: "2026-12-14",
          // Monday is a holiday: the menu now starts on Tuesday.
          weekStart: "2026-12-15",
          weekEnd: "2026-12-18",
          weekLabel: "15.12 – 18.12.2026",
          savedWeekStart: "2026-12-14T00:00:00.000Z",
        },
        MENUS
      )
    ).toBeUndefined();
    expect(findMenuWeekProblem({ weekStart: undefined }, MENUS)).toBeUndefined();
  });

  it("refuses another week over a saved menu", () => {
    const problem = findMenuWeekProblem(
      {
        slug: "2026-12-14",
        weekStart: "2026-12-21",
        savedWeekStart: "2026-12-14",
      },
      MENUS
    );
    expect(problem).toContain("Това е менюто за седмица 14.12 – 18.12.2026.");
    expect(problem).toContain("„Нов запис“");
  });

  it("refuses a second new menu for the same week, whatever its first day", () => {
    for (const weekStart of ["2026-12-14", "2026-12-15", "2026-12-13"]) {
      expect(findMenuWeekProblem({ weekStart }, MENUS), weekStart).toContain(
        "За седмица 14.12 – 18.12.2026 вече има меню."
      );
    }
  });

  it("refuses dates and a period that do not belong together", () => {
    expect(
      findMenuWeekProblem({ weekStart: "2026-12-21", weekEnd: "2026-12-18" }, MENUS)
    ).toContain("Двете дати не са от една седмица: 21.12.2026 и 18.12.2026.");
    expect(
      findMenuWeekProblem({ weekStart: "2026-12-21", weekEnd: "2027-01-01" }, MENUS)
    ).toContain("Двете дати");
    expect(
      findMenuWeekProblem(
        { weekStart: "2026-12-21", weekLabel: "14.12 – 18.12.2026" },
        MENUS
      )
    ).toContain("Периодът „14.12 – 18.12.2026“ не отговаря");
    expect(
      findMenuWeekProblem(
        {
          weekStart: "2026-12-28",
          weekEnd: "2027-01-01",
          weekLabel: "Коледна седмица",
        },
        MENUS
      )
    ).toBeUndefined();
  });

  it("refuses days that are dated in another week", () => {
    const daysFrom = (...dates: string[]) => dates.map((date) => ({ date }));
    const week = {
      weekStart: "2026-12-21",
      weekEnd: "2026-12-25",
      weekLabel: "21.12 – 25.12.2026",
    };
    const oldDays = daysFrom("14.12", "15.12", "16.12", "17.12", "18.12");
    const problem = findMenuWeekProblem({ ...week, days: oldDays }, MENUS);
    expect(problem).toContain("14.12");
    expect(problem).toContain("21.12 – 25.12.2026");

    for (const days of [
      undefined, // A menu with only PDF files.
      [],
      daysFrom("21.12", "22.12", "23.12", "24.12", "25.12"),
      daysFrom("", "няма"),
      [null, {}],
    ]) {
      expect(findMenuWeekProblem({ ...week, days }, MENUS)).toBeUndefined();
    }
    // Over New Year, and a week that starts on Tuesday after a holiday.
    expect(
      findMenuWeekProblem(
        { weekStart: "2026-12-29", days: daysFrom("28.12", "29.12", "1.1.2027") },
        MENUS
      )
    ).toBeUndefined();
  });

  it("still saves an old entry whose days were already dated wrongly", () => {
    const days = [{ date: "07.12" }];
    const menu = {
      slug: "2026-12-14",
      weekStart: "2026-12-14",
      savedWeekStart: "2026-12-14",
      days,
    };
    expect(findMenuWeekProblem({ ...menu, savedDays: days }, MENUS)).toBeUndefined();
    expect(
      findMenuWeekProblem({ ...menu, savedDays: [{ date: "14.12" }] }, MENUS)
    ).toContain("07.12");
  });
});

describe("describeMenuSchedule", () => {
  it("does not alarm before anything is entered in a new menu", () => {
    const menu = { weekStart: "2026-12-14" };
    const open = describeMenuSchedule({ ...menu, isUntouched: true }, MENUS, THURSDAY);
    expect(open?.tone).toBe("start");
    expect(open?.message).toContain("За седмица 14.12 – 18.12.2026 вече има меню.");
    // Friday and the period follow Monday, so only Monday is named.
    expect(open?.message).toContain("„Понеделник (начална дата)“");
    expect(open?.message).not.toContain("сменете датите");
    expect(describeMenuSchedule(menu, MENUS, THURSDAY)?.tone).toBe("problem");
    expect(
      describeMenuSchedule(
        { weekStart: "2026-12-21", isUntouched: true },
        MENUS,
        THURSDAY
      )?.tone
    ).toBe("waiting");
  });

  it("says when a future menu will show and what shows now", () => {
    expect(
      describeMenuSchedule({ weekStart: "2026-12-21" }, MENUS, THURSDAY)
    ).toEqual({
      tone: "waiting",
      message:
        "След като го запазите, това меню ще чака. Сайтът ще го покаже сам в понеделник, 21.12.2026, в 00:00 ч.",
      now: "Сега на сайта: менюто за седмица 14.12 – 18.12.2026.",
      waiting: [],
    });
    expect(
      describeMenuSchedule(
        { slug: "2026-12-14", weekStart: "2026-12-14", savedWeekStart: "2026-12-14" },
        [saved("2026-12-28"), ...MENUS, saved("2026-12-21")],
        "2026-12-20"
      )
    ).toEqual({
      tone: "live",
      message: "Това меню се показва на сайта до неделя, 20.12.2026, включително.",
      now: "Сега на сайта: менюто за седмица 14.12 – 18.12.2026.",
      waiting: [
        "Седмица 21.12 – 25.12.2026: от понеделник, 21.12.2026",
        "Седмица 28.12 – 01.01.2027: от понеделник, 28.12.2026",
      ],
    });
  });

  it("says when this week has no menu", () => {
    const past = { slug: "2026-12-07", weekStart: "2026-12-07" };
    expect(describeMenuSchedule(past, [MENUS[0]], THURSDAY)).toMatchObject({
      tone: "past",
      now: "За тази седмица няма меню. Сайтът показва предишното, за седмица 07.12 – 11.12.2026, с бележка за родителите.",
    });
    expect(
      describeMenuSchedule({ weekStart: "2026-12-21" }, [], THURSDAY)?.now
    ).toBe("За тази седмица няма меню и сайтът казва това на родителите.");
  });

  it("warns about two saved menus for one week and names the one in use", () => {
    const menus = [saved("2026-12-14"), saved("2026-12-14", "2026-12-07")];
    const open = (slug: string) =>
      describeMenuSchedule({ slug, weekStart: "2026-12-14" }, menus, THURSDAY);
    expect(open("2026-12-14")).toMatchObject({ tone: "problem" });
    expect(open("2026-12-14")?.message).toContain("използва само това");
    expect(open("2026-12-07")?.message).toContain("използва само другото");
  });
});

describe("loadSavedMenus", () => {
  it("reads the saved menus and skips odd ones", async () => {
    const node = (filename: string, weekStart: string | null) => ({
      node: { weekStart, _sys: { filename } },
    });
    const edges = [
      node("2026-12-14", "2026-12-14T00:00:00.000Z"),
      node("broken", null),
      null,
    ];
    const cms = {
      api: { tina: { request: async () => ({ menuConnection: { edges } }) } },
    };
    expect(await loadSavedMenus(cms)).toEqual([saved("2026-12-14")]);
    // Kept for the dates of the next new menu form.
    expect(getRememberedSavedMenus()).toEqual([saved("2026-12-14")]);
  });

  it("reads the PDFs in one spelling (staging r2.dev → canonical)", async () => {
    const edges = [
      {
        node: {
          weekStart: "2026-12-14",
          pdfKindergarten: "https://pub-abc123.r2.dev/menus/kg.pdf",
          pdfNursery: "",
          _sys: { filename: "2026-12-14" },
        },
      },
    ];
    const cms = {
      api: { tina: { request: async () => ({ menuConnection: { edges } }) } },
    };
    expect(await loadSavedMenus(cms)).toEqual([
      {
        ...saved("2026-12-14"),
        pdfKindergarten: "https://media.ilindenche.net/menus/kg.pdf",
      },
    ]);
  });
});

describe("findStalePdfProblems", () => {
  const findStalePdfProblem = (...args: Parameters<typeof findStalePdfProblems>) =>
    findStalePdfProblems(...args).join(" ") || undefined;

  const LAST_WEEK = {
    ...saved("2026-12-14"),
    pdfKindergarten: "https://media.ilindenche.net/menus/2026-12-14-kg.pdf",
    pdfNursery: "https://media.ilindenche.net/menus/2026-12-14-yasla.pdf",
  };

  it("refuses last week's PDF in a duplicated menu", () => {
    const problem = findStalePdfProblem(
      {
        weekStart: "2026-12-21",
        pdfNursery: "https://pub-abc123.r2.dev/menus/2026-12-14-yasla.pdf",
      },
      [LAST_WEEK]
    );
    expect(problem).toContain("Ясла");
    expect(problem).toContain("14.12 – 18.12.2026");
    // findMenuWeekProblem reports it too, so Save and the notice say so.
    expect(
      findMenuWeekProblem(
        {
          weekStart: "2026-12-21",
          pdfKindergarten: LAST_WEEK.pdfKindergarten,
        },
        [LAST_WEEK]
      )
    ).toContain("Детска градина");
  });

  it("lets a new PDF, no PDF, and a menu's own saved PDF through", () => {
    expect(
      findStalePdfProblem(
        { weekStart: "2026-12-21", pdfKindergarten: "https://media.ilindenche.net/menus/new.pdf" },
        [LAST_WEEK]
      )
    ).toBeUndefined();
    expect(findStalePdfProblem({ weekStart: "2026-12-21" }, [LAST_WEEK])).toBeUndefined();
    expect(
      findStalePdfProblem(
        {
          slug: "2026-12-14",
          weekStart: "2026-12-14",
          pdfKindergarten: LAST_WEEK.pdfKindergarten,
          savedPdfKindergarten: LAST_WEEK.pdfKindergarten,
        },
        [LAST_WEEK]
      )
    ).toBeUndefined();
  });

  it("refuses another menu's PDF picked into an existing menu", () => {
    expect(
      findStalePdfProblem(
        {
          slug: "2026-12-21",
          weekStart: "2026-12-21",
          pdfKindergarten: LAST_WEEK.pdfKindergarten,
          savedPdfKindergarten: undefined,
        },
        [LAST_WEEK, saved("2026-12-21")]
      )
    ).toContain("14.12 – 18.12.2026");
  });
});

describe("createSaveWatcher", () => {
  it("fires once when a save goes through, not on every keystroke after a refusal", () => {
    const isSaveDone = createSaveWatcher();
    // She types; nothing is being saved.
    expect(isSaveDone({ submitting: false, pristine: false })).toBe(false);
    // A refused save: submitting, then back with her changes still unsaved.
    expect(isSaveDone({ submitting: true, pristine: false })).toBe(false);
    expect(isSaveDone({ submitting: false, pristine: false })).toBe(false);
    // Typing after the refusal (final-form's submitSucceeded is true here).
    expect(isSaveDone({ submitting: false, pristine: false })).toBe(false);
    expect(isSaveDone({ submitting: false, pristine: false })).toBe(false);
    // A real save: Tina re-initialises the form before submitting ends.
    expect(isSaveDone({ submitting: true, pristine: false })).toBe(false);
    expect(isSaveDone({ submitting: true, pristine: true })).toBe(false);
    expect(isSaveDone({ submitting: false, pristine: true })).toBe(true);
    // Later changes do not count as another save.
    expect(isSaveDone({ submitting: false, pristine: true })).toBe(false);
    expect(isSaveDone({ submitting: false, pristine: false })).toBe(false);
  });
});
