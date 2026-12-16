import { describe, expect, it } from "vitest";
import {
  countMatchingMealsInDay,
  countMatchingMealsInMenu,
  countNurseryDiffMeals,
  menuHref,
  unitFromZvenoParam,
  zvenoParamForUnit,
} from "@/components/menu/menu-helpers";
import {
  buildNurseryOverridesFromDays,
  carryOverClosedNotes,
  resolveMenuForUnit,
} from "@/lib/menu-parser";
import {
  addDaysIso,
  getMenuMondayIso,
  getWeekMondayIso,
  pickOneMenuPerWeek,
  selectMenuWeek,
  selectRecentWeeklyMenus,
} from "@/lib/menu-week";
import { getSofiaDateIso } from "@/lib/sofia-date";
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

  it("takes the week from the first day of a menu", () => {
    expect(getMenuMondayIso(week("2026-12-14"))).toBe("2026-12-14");
    // Monday is a holiday: the menu starts on Tuesday.
    expect(getMenuMondayIso(week("2026-12-15"))).toBe("2026-12-14");
    // Picked one day early (Sunday): still the week that follows.
    expect(getMenuMondayIso(week("2026-12-13"))).toBe("2026-12-14");
    // A wrong last day does not stretch the menu over two weeks.
    expect(getMenuMondayIso(week("2026-12-14", "2026-12-25"))).toBe("2026-12-14");
  });
});

describe("selectMenuWeek", () => {
  const slugs = (menus: readonly { slug: string }[]) => menus.map((m) => m.slug);

  it("shows the week that contains today, whatever the order", () => {
    const result = selectMenuWeek([DEC_07, DEC_14], "2026-12-16");
    expect(result.menu?.slug).toBe("2026-12-14");
    expect(result.status).toBe("current");
    expect(slugs(result.archive)).toEqual(["2026-12-07"]);
    expect(selectMenuWeek([DEC_14, DEC_07], "2026-12-16")).toEqual(result);
  });

  it("keeps this week's menu until Sunday when next week's is uploaded early", () => {
    const menus = [DEC_21, DEC_14, DEC_07];
    for (const today of ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]) {
      const result = selectMenuWeek(menus, today);
      expect(result.menu?.slug, today).toBe("2026-12-14");
      expect(result.status, today).toBe("current");
      expect(slugs(result.archive), today).toEqual(["2026-12-07"]);
    }
    const monday = selectMenuWeek(menus, "2026-12-21");
    expect(monday.menu?.slug).toBe("2026-12-21");
    expect(monday.status).toBe("current");
    expect(slugs(monday.archive)).toEqual(["2026-12-14", "2026-12-07"]);
  });

  it("this week missing: the newest past week, marked as stale", () => {
    for (const menus of [[DEC_07], [DEC_07, DEC_21]]) {
      const result = selectMenuWeek(menus, "2026-12-16");
      expect(result.menu?.slug).toBe("2026-12-07");
      expect(result.status).toBe("stale");
      expect(result.archive).toEqual([]);
    }
  });

  it("never returns a later week, even when there is nothing else", () => {
    const none = { menu: null, status: "none", archive: [] };
    expect(selectMenuWeek([DEC_28, DEC_21], "2026-12-15")).toEqual(none);
    expect(selectMenuWeek([DEC_21], "2026-12-20")).toEqual(none);
    expect(selectMenuWeek([], "2026-12-15")).toEqual(none);
  });

  it("keeps the week of 28.12.2026 over New Year, until 04.01.2027", () => {
    const menus = [DEC_21, DEC_28, JAN_04];
    for (const today of ["2026-12-28", "2026-12-31", "2027-01-01", "2027-01-03"]) {
      expect(selectMenuWeek(menus, today).menu?.slug, today).toBe("2026-12-28");
      expect(selectMenuWeek(menus, today).status, today).toBe("current");
    }
    expect(selectMenuWeek(menus, "2027-01-04").menu?.slug).toBe("2027-01-04");
    expect(selectMenuWeek([DEC_21, DEC_28], "2027-01-04")).toMatchObject({
      menu: { slug: "2026-12-28" },
      status: "stale",
    });
  });

  it("switches exactly at Monday 00:00 in Sofia, in winter and in summer time", () => {
    for (const [lastSecond, before, after] of [
      ["2026-12-20T21:59:59Z", "2026-12-14", "2026-12-21"], // winter, UTC+2
      ["2027-06-13T20:59:59Z", "2027-06-07", "2027-06-14"], // summer, UTC+3
      ["2027-03-28T20:59:59Z", "2027-03-22", "2027-03-29"], // clocks go forward
      ["2027-10-31T21:59:59Z", "2027-10-25", "2027-11-01"], // clocks go back
      ["2027-01-03T21:59:59Z", "2026-12-28", "2027-01-04"], // over New Year
    ]) {
      const menus = [week(before), week(after)];
      const sunday = new Date(lastSecond);
      const monday = new Date(sunday.getTime() + 1000);
      const slugAt = (now: Date) =>
        selectMenuWeek(menus, getSofiaDateIso(now)).menu?.slug;
      expect(slugAt(sunday), lastSecond).toBe(before);
      expect(slugAt(monday), lastSecond).toBe(after);
    }
  });
});

describe("two menus for the same week", () => {
  it("uses the one named after its Monday, else the last by name", () => {
    const overwritten = { ...week("2026-12-14"), slug: "2026-12-07" };
    const tuesday = week("2026-12-15");
    for (const menus of [
      [overwritten, DEC_14, tuesday],
      [tuesday, DEC_14, overwritten],
    ]) {
      expect(pickOneMenuPerWeek(menus)).toEqual([DEC_14]);
    }
    expect(pickOneMenuPerWeek([overwritten, tuesday])).toEqual([tuesday]);
    expect(pickOneMenuPerWeek([tuesday, overwritten])).toEqual([tuesday]);
  });

  it("lists the week once in the archive", () => {
    const double = { ...week("2026-12-07"), slug: "menyu" };
    expect(
      selectMenuWeek([double, DEC_07, DEC_14], "2026-12-16").archive
    ).toEqual([DEC_07]);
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
});

describe("selectRecentWeeklyMenus", () => {
  // Newest first, as the content loader returns them.
  const menus = [
    week("2026-12-14"),
    week("2026-12-07"),
    week("2026-06-29"),
    week("2026-06-22"),
    week("2026-06-15"),
  ];

  const recent = (todayIso: string, pastCount?: number) =>
    selectRecentWeeklyMenus(menus, todayIso, pastCount).map((m) => m.slug);

  it("keeps this and later weeks plus the newest past ones, newest first", () => {
    const expected = ["2026-12-14", "2026-12-07", "2026-06-29"];
    // Sunday still belongs to the week of 07.12.
    expect(recent("2026-12-13", 1)).toEqual(expected);
    expect(recent("2026-12-09", 1)).toEqual(expected);
    expect(recent("2026-12-14", 2)).toEqual(expected);
    expect(recent("2027-01-10", 0)).toEqual([]);
    expect(recent("2026-06-08", 0)).toHaveLength(5);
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
