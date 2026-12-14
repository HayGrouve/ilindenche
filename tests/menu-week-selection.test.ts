import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  countMatchingMealsInDay,
  countMatchingMealsInMenu,
  countNurseryDiffMeals,
  getMenuWeekRelation,
  getWeekMondayIso,
  getWeekTabLabel,
  isWeekendIso,
  menuHref,
  selectMenuWeek,
  unitFromZvenoParam,
  wantsLaterWeek,
  zvenoParamForUnit,
} from "@/components/menu/menu-helpers";
import { getRecentWeeklyMenus, selectRecentWeeklyMenus } from "@/lib/content";
import {
  buildNurseryOverridesFromDays,
  carryOverClosedNotes,
  resolveMenuForUnit,
} from "@/lib/menu-parser";
import {
  weeklyMenuDaySchema,
  type WeeklyMenu,
  type WeeklyMenuDay,
} from "@/lib/types";

function week(weekStart: string, weekEnd = addDaysIso(weekStart, 4)) {
  return { slug: weekStart, weekStart, weekEnd, weekLabel: "" };
}

const DEC_07 = week("2026-12-07");
const DEC_14 = week("2026-12-14");
const DEC_21 = week("2026-12-21");
const DEC_28 = week("2026-12-28"); // 28.12.2026 – 01.01.2027
const JAN_04 = week("2027-01-04");

describe("calendar helpers", () => {
  it("finds the Monday of the Mon–Sun week, across months and years", () => {
    expect(getWeekMondayIso("2026-12-14")).toBe("2026-12-14");
    expect(getWeekMondayIso("2026-12-17")).toBe("2026-12-14");
    expect(getWeekMondayIso("2026-12-20")).toBe("2026-12-14"); // Sunday
    expect(getWeekMondayIso("2027-01-01")).toBe("2026-12-28");
    expect(getWeekMondayIso("2027-01-03")).toBe("2026-12-28");
    expect(addDaysIso("2026-12-28", 7)).toBe("2027-01-04");
  });

  it("detects weekends", () => {
    expect(isWeekendIso("2026-12-19")).toBe(true);
    expect(isWeekendIso("2026-12-20")).toBe(true);
    expect(isWeekendIso("2026-12-18")).toBe(false);
  });
});

describe("selectMenuWeek", () => {
  it("mid-week: shows the week that contains today", () => {
    const result = selectMenuWeek([DEC_07, DEC_14], "2026-12-16");
    expect(result.menu?.slug).toBe("2026-12-14");
    expect(result.status).toBe("current");
    expect(result.laterMenu).toBeNull();
  });

  it("is independent of input order (newest-first from content.ts)", () => {
    const result = selectMenuWeek([DEC_21, DEC_14, DEC_07], "2026-12-15");
    expect(result.menu?.slug).toBe("2026-12-14");
    expect(result.laterMenu?.slug).toBe("2026-12-21");
  });

  it("mid-week with next week already published: still this week, next as a tab", () => {
    const result = selectMenuWeek([DEC_07, DEC_14, DEC_21], "2026-12-17");
    expect(result.menu?.slug).toBe("2026-12-14");
    expect(result.status).toBe("current");
    expect(result.laterMenu?.slug).toBe("2026-12-21");
  });

  it("weekend: switches to next week's menu when it is published", () => {
    const saturday = selectMenuWeek([DEC_14, DEC_21], "2026-12-19");
    expect(saturday.menu?.slug).toBe("2026-12-21");
    expect(saturday.status).toBe("next");

    const sunday = selectMenuWeek([DEC_14, DEC_21], "2026-12-20");
    expect(sunday.menu?.slug).toBe("2026-12-21");
    expect(sunday.status).toBe("next");
  });

  it("weekend: keeps the week just finished when next week is not out yet", () => {
    const result = selectMenuWeek([DEC_07, DEC_14], "2026-12-19");
    expect(result.menu?.slug).toBe("2026-12-14");
    expect(result.status).toBe("current");
    expect(result.laterMenu).toBeNull();
  });

  it("current week missing: newest past week, flagged as stale", () => {
    const result = selectMenuWeek([DEC_07], "2026-12-14");
    expect(result.menu?.slug).toBe("2026-12-07");
    expect(result.status).toBe("stale");
    expect(result.laterMenu).toBeNull();
  });

  it("current week missing but a later week exists: stale + later tab", () => {
    const result = selectMenuWeek([DEC_07, DEC_21], "2026-12-16");
    expect(result.menu?.slug).toBe("2026-12-07");
    expect(result.status).toBe("stale");
    expect(result.laterMenu?.slug).toBe("2026-12-21");
  });

  it("only future weeks: shows the nearest one as upcoming-only", () => {
    const result = selectMenuWeek([DEC_28, DEC_21], "2026-12-15");
    expect(result.menu?.slug).toBe("2026-12-21");
    expect(result.status).toBe("upcoming-only");
    expect(result.laterMenu?.slug).toBe("2026-12-28");
  });

  it("no menus at all", () => {
    expect(selectMenuWeek([], "2026-12-15")).toEqual({
      menu: null,
      status: "none",
      laterMenu: null,
    });
  });

  describe("year boundary: week of 28.12.2026 – 01.01.2027", () => {
    it("New Year's Eve and New Year's Day stay in the 28.12 week", () => {
      for (const today of ["2026-12-31", "2027-01-01"]) {
        const result = selectMenuWeek([DEC_21, DEC_28, JAN_04], today);
        expect(result.menu?.slug).toBe("2026-12-28");
        expect(result.status).toBe("current");
        expect(result.laterMenu?.slug).toBe("2027-01-04");
      }
    });

    it("the weekend of 02–03.01.2027 moves to the 04.01.2027 week", () => {
      const result = selectMenuWeek([DEC_28, JAN_04], "2027-01-02");
      expect(result.menu?.slug).toBe("2027-01-04");
      expect(result.status).toBe("next");
    });

    it("Monday 04.01.2027 without its menu falls back to 28.12 as stale", () => {
      const result = selectMenuWeek([DEC_21, DEC_28], "2027-01-04");
      expect(result.menu?.slug).toBe("2026-12-28");
      expect(result.status).toBe("stale");
    });
  });
});

describe("week relation labels", () => {
  it("labels this / next / past / later weeks relative to today", () => {
    expect(getMenuWeekRelation(DEC_14, "2026-12-16")).toBe("this");
    expect(getMenuWeekRelation(DEC_21, "2026-12-16")).toBe("next");
    expect(getMenuWeekRelation(DEC_28, "2026-12-16")).toBe("later");
    expect(getMenuWeekRelation(DEC_07, "2026-12-16")).toBe("past");
    expect(getMenuWeekRelation(JAN_04, "2027-01-02")).toBe("next");

    expect(getWeekTabLabel(DEC_14, "2026-12-16")).toBe("Тази седмица");
    expect(getWeekTabLabel(DEC_21, "2026-12-16")).toBe("Следваща седмица");
    expect(getWeekTabLabel(DEC_07, "2026-12-16")).toBe(
      "Последно публикувано"
    );
    expect(getWeekTabLabel(DEC_28, "2026-12-16")).toBe(
      "Седмица 28.12.2026 – 01.01.2027"
    );
  });
});

describe("Звено deep links", () => {
  it("maps ?zveno= values to units and back", () => {
    expect(unitFromZvenoParam("yasla")).toBe("nursery");
    expect(unitFromZvenoParam(" Gradina ")).toBe("kindergarten");
    expect(unitFromZvenoParam("other")).toBeNull();
    expect(unitFromZvenoParam(null)).toBeNull();
    expect(zvenoParamForUnit("nursery")).toBe("yasla");
  });

  it("builds menu links for each unit", () => {
    expect(menuHref("nursery")).toBe("/sedmichno-menyu?zveno=yasla");
    expect(menuHref("kindergarten")).toBe("/sedmichno-menyu?zveno=gradina");
    expect(menuHref()).toBe("/sedmichno-menyu");
  });

  it("links to the later published week with ?sedmitsa=sledvashta", () => {
    expect(menuHref("nursery", { laterWeek: true })).toBe(
      "/sedmichno-menyu?zveno=yasla&sedmitsa=sledvashta"
    );
    expect(menuHref(null, { laterWeek: true })).toBe(
      "/sedmichno-menyu?sedmitsa=sledvashta"
    );
    expect(wantsLaterWeek("?zveno=yasla&sedmitsa=sledvashta")).toBe(true);
    expect(wantsLaterWeek("?sedmitsa=other")).toBe(false);
    expect(wantsLaterWeek("")).toBe(false);
  });
});

describe("selectRecentWeeklyMenus", () => {
  // Newest first, as `getAllWeeklyMenus` returns them.
  const menus = [
    week("2026-12-14"),
    week("2026-12-07"),
    week("2026-06-29"),
    week("2026-06-22"),
    week("2026-06-15"),
  ];

  it("keeps upcoming weeks plus the newest finished ones, newest first", () => {
    expect(
      selectRecentWeeklyMenus(menus, "2026-12-13", 2).map((m) => m.slug)
    ).toEqual(["2026-12-14", "2026-12-07", "2026-06-29"]);
    // Mid-week: the running week counts as upcoming.
    expect(
      selectRecentWeeklyMenus(menus, "2026-12-09", 1).map((m) => m.slug)
    ).toEqual(["2026-12-14", "2026-12-07", "2026-06-29"]);
    expect(
      selectRecentWeeklyMenus(menus, "2027-01-10", 0).map((m) => m.slug)
    ).toEqual([]);
  });

  it("reads the published menus (structure only)", () => {
    const recent = getRecentWeeklyMenus("2026-12-14");
    for (const menu of recent) {
      expect(menu.weekStart <= menu.weekEnd).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Closed days (`closedNote`, #46)
// ---------------------------------------------------------------------------

function day(
  dayKey: WeeklyMenuDay["dayKey"],
  date: string,
  extra: Partial<WeeklyMenuDay> = {}
): WeeklyMenuDay {
  return weeklyMenuDaySchema.parse({
    dayKey,
    dayLabel: dayKey,
    shortLabel: dayKey,
    date,
    breakfast: { text: "Мляко с овесени ядки", allergens: ["dairy", "gluten"] },
    lunchFirst: { text: "Супа", allergens: ["gluten"] },
    lunchSecond: { text: "Риба", allergens: ["fish"] },
    lunchThird: { text: "Плод", allergens: [] },
    afternoonSnack: { text: "Кекс", allergens: ["egg"] },
    ...extra,
  });
}

const CLOSED_WEEK: WeeklyMenu = {
  slug: "2026-12-21",
  weekStart: "2026-12-21",
  weekEnd: "2026-12-25",
  weekLabel: "21.12 – 25.12.2026",
  breadNoteKindergarten: "",
  breadNoteNursery: "",
  days: [
    day("mon", "21.12"),
    day("tue", "22.12"),
    day("wed", "23.12", {
      nurseryOverride: { lunchSecond: { text: "Пиле", allergens: [] } },
    }),
    weeklyMenuDaySchema.parse({
      dayKey: "thu",
      dayLabel: "Четвъртък",
      shortLabel: "Чт",
      date: "24.12",
      closedNote: "Неучебен ден – Бъдни вечер",
    }),
    day("fri", "25.12", {
      closedNote: "  Неучебен ден – Коледа  ",
      nurseryOverride: { breakfast: { text: "Каша" } },
    }),
  ],
};

describe("closed menu days", () => {
  it("parses a closed day with no meals at all", () => {
    const closed = CLOSED_WEEK.days[3];
    expect(closed.closedNote).toBe("Неучебен ден – Бъдни вечер");
    expect(closed.breakfast).toEqual({ text: "", allergens: [] });
    expect(closed.afternoonSnack).toEqual({ text: "", allergens: [] });
  });

  it("drops an empty closedNote", () => {
    expect(day("mon", "21.12", { closedNote: "   " }).closedNote).toBeUndefined();
  });

  it("carries the trimmed note into the resolved day and clears nursery diffs", () => {
    const nursery = resolveMenuForUnit(CLOSED_WEEK, "nursery");
    expect(nursery.days[4].closedNote).toBe("Неучебен ден – Коледа");
    expect(nursery.days[4].hasNurseryDiff).toBe(false);
    expect(nursery.days[2].hasNurseryDiff).toBe(true);
    expect(nursery.days[0].closedNote).toBeUndefined();
    expect(countNurseryDiffMeals(nursery.days)).toBe(1);
  });

  it("does not count closed days in allergen matches", () => {
    const kg = resolveMenuForUnit(CLOSED_WEEK, "kindergarten");
    expect(countMatchingMealsInDay(kg.days[0], ["gluten"])).toBe(2);
    expect(countMatchingMealsInDay(kg.days[4], ["gluten"])).toBe(0);
    // 3 open days × 2 gluten meals
    expect(countMatchingMealsInMenu(kg.days, ["gluten"])).toBe(6);
  });

  it("keeps closed notes when the Word table is pasted again", () => {
    const pasted = [day("mon", "21.12"), day("thu", "24.12")];
    const merged = carryOverClosedNotes(
      [
        { dayKey: "thu", closedNote: "Неучебен ден" },
        { dayKey: "mon", closedNote: "" },
        null,
      ],
      pasted
    );
    expect(merged[0].closedNote).toBeUndefined();
    expect(merged[1].closedNote).toBe("Неучебен ден");
    expect(merged[1].lunchFirst.text).toBe("Супа");
  });

  it("keeps closed notes when the Ясла differences are applied", () => {
    const nurseryPaste = CLOSED_WEEK.days.map((d) => ({
      ...d,
      lunchFirst: { text: "Крем супа", allergens: [] },
    }));
    const merged = buildNurseryOverridesFromDays(CLOSED_WEEK.days, nurseryPaste);
    expect(merged[3].closedNote).toBe("Неучебен ден – Бъдни вечер");
    expect(merged[4].closedNote).toBe("Неучебен ден – Коледа");
    expect(merged[0].closedNote).toBeUndefined();
  });
});
