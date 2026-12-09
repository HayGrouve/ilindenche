import { describe, expect, it } from "vitest";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import type { WeeklyMenu } from "@/lib/types";
import {
  countMatchingMealsInDay,
  countMatchingMealsInMenu,
  countNurseryDiffMeals,
  formatAllergenHighlightSummary,
  formatIsoDateBg,
  formatWeekArchiveLabel,
  getActiveWeekdayIndex,
  getMatchingAllergens,
  getPdfLinksForMenu,
  getTodayDayKey,
  getTodayIndexInMenu,
  hasAnyPdf,
  hasBreadNoteDiff,
  isDateWithinMenuWeek,
  isPdfOnlyMenu,
  mealHasSelectedAllergen,
  parseLocalIsoDate,
  resolveInitialDayIndex,
} from "@/components/menu/menu-helpers";

const SAMPLE_STRUCTURED_MENU: WeeklyMenu = {
  slug: "2026-12-07",
  weekStart: "2026-12-07",
  weekEnd: "2026-12-11",
  weekLabel: "07.12 – 11.12.2026",
  published: true,
  breadNoteKindergarten:
    "Пон. и Сряда – Пълнозърнест хляб; Вт., Четв. и Петък – Добруджа хляб",
  breadNoteNursery: "Пон.–Петък – Добруджа хляб",
  pdfKindergarten:
    "https://media.ilindenche.net/menus/2026-12-07-detska-gradina.pdf",
  pdfNursery: "https://media.ilindenche.net/menus/2026-12-07-yasla.pdf",
  days: [
    {
      dayKey: "mon",
      dayLabel: "Понеделник",
      shortLabel: "Пон",
      date: "07.12",
      breakfast: {
        text: "Макарони с масло и сирене",
        snack10: "Плод Био Портокал",
        allergens: ["gluten", "dairy"],
      },
      lunchFirst: {
        text: "Супа от пилешко месо",
        allergens: ["gluten", "dairy", "egg"],
      },
      lunchSecond: {
        text: "Ризото със зеленчуци",
        allergens: ["gluten"],
      },
      lunchThird: {
        text: "Плод",
        allergens: [],
      },
      afternoonSnack: {
        text: "Сандвич с масло и халва, Айрян",
        allergens: ["gluten", "dairy"],
      },
    },
    {
      dayKey: "tue",
      dayLabel: "Вторник",
      shortLabel: "Вт",
      date: "08.12",
      breakfast: {
        text: "Сандвич с масло, шарена сол и маслини, Чай с лимон",
        snack10: "Кисело мляко",
        allergens: ["gluten", "dairy", "egg"],
      },
      lunchFirst: {
        text: "Таратор",
        allergens: ["gluten", "dairy"],
      },
      lunchSecond: {
        text: "Пуешко с булгур",
        allergens: ["gluten"],
      },
      lunchThird: {
        text: "Плод",
        allergens: [],
      },
      afternoonSnack: {
        text: "Кисело мляко с бисквити",
        allergens: ["gluten", "dairy"],
      },
    },
    {
      dayKey: "wed",
      dayLabel: "Сряда",
      shortLabel: "Ср",
      date: "09.12",
      breakfast: {
        text: "Корнфлейкс с прясно мляко",
        snack10: "Мандарина",
        allergens: ["gluten", "dairy"],
      },
      lunchFirst: {
        text: "Супа от леща",
        allergens: ["gluten"],
      },
      lunchSecond: {
        text: "Риба на фурна със задушен ориз и салата",
        allergens: ["gluten", "dairy", "fish"],
      },
      lunchThird: {
        text: "Плод",
        allergens: [],
      },
      afternoonSnack: {
        text: "Сандвич с масло и извара, Студен чай",
        allergens: ["gluten", "dairy"],
      },
    },
    {
      dayKey: "thu",
      dayLabel: "Четвъртък",
      shortLabel: "Чт",
      date: "10.12",
      breakfast: {
        text: "Сандвич с масло и мед, Чай с лимон",
        snack10: "Сирене",
        allergens: ["gluten", "dairy", "honey"],
      },
      lunchFirst: {
        text: "Доматена супа",
        allergens: ["gluten", "dairy", "egg"],
      },
      lunchSecond: {
        text: "Свинско месо със зеле на фурна",
        allergens: ["gluten"],
      },
      lunchThird: {
        text: "Плод",
        allergens: [],
      },
      afternoonSnack: {
        text: "Кифла, Айрян",
        allergens: ["gluten", "dairy", "egg"],
      },
      nurseryOverride: {
        breakfast: {
          text: "Сандвич с масло и шарена сол, Чай с лимон",
          allergens: ["gluten", "dairy"],
        },
      },
    },
    {
      dayKey: "fri",
      dayLabel: "Петък",
      shortLabel: "Пт",
      date: "11.12",
      breakfast: {
        text: "Баничка, Чай с лимон",
        snack10: "Ябълка",
        allergens: ["gluten", "dairy", "egg"],
      },
      lunchFirst: {
        text: "Супа от свинско месо",
        allergens: ["gluten", "dairy", "egg"],
      },
      lunchSecond: {
        text: "Боб яхния, Кисела краставичка",
        allergens: ["gluten"],
      },
      lunchThird: {
        text: "Плод",
        allergens: [],
      },
      afternoonSnack: {
        text: "Пудинг с ванилия",
        allergens: ["gluten", "dairy"],
      },
    },
  ],
};

const SAMPLE_PDF_ONLY_MENU: WeeklyMenu = {
  slug: "2026-11-30",
  weekStart: "2026-11-30",
  weekEnd: "2026-12-04",
  weekLabel: "30.11 – 04.12.2026",
  published: true,
  breadNoteKindergarten: "",
  breadNoteNursery: "",
  pdfKindergarten:
    "https://media.ilindenche.net/menus/2026-11-30-detska-gradina.pdf",
  pdfNursery: "https://media.ilindenche.net/menus/2026-11-30-yasla.pdf",
  days: [],
};

describe("active-day weekday resolution", () => {
  it("maps Monday–Friday to indices 0–4", () => {
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-07"))).toBe(0); // Mon
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-08"))).toBe(1); // Tue
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-09"))).toBe(2); // Wed
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-10"))).toBe(3); // Thu
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-11"))).toBe(4); // Fri
  });

  it("falls back to Monday (index 0) on Saturday and Sunday", () => {
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-12"))).toBe(0); // Sat
    expect(getActiveWeekdayIndex(parseLocalIsoDate("2026-12-13"))).toBe(0); // Sun
    expect(getTodayDayKey(parseLocalIsoDate("2026-12-12"))).toBeNull();
    expect(getTodayDayKey(parseLocalIsoDate("2026-12-13"))).toBeNull();
  });

  it("resolves initial day index against menu days and handles empty arrays", () => {
    const kg = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "kindergarten");
    expect(resolveInitialDayIndex(kg.days, parseLocalIsoDate("2026-12-09"))).toBe(2);
    expect(resolveInitialDayIndex(kg.days, parseLocalIsoDate("2026-12-12"))).toBe(0);
    expect(resolveInitialDayIndex([], parseLocalIsoDate("2026-12-09"))).toBe(0);
  });

  it("highlights today only when weekday falls inside the menu's week range", () => {
    const kg = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "kindergarten");
    expect(isDateWithinMenuWeek(kg, parseLocalIsoDate("2026-12-09"))).toBe(true);
    expect(getTodayIndexInMenu(kg, parseLocalIsoDate("2026-12-09"))).toBe(2);
    // Weekend -> no "Днес" highlight
    expect(getTodayIndexInMenu(kg, parseLocalIsoDate("2026-12-12"))).toBe(-1);
    // Different week (archived/future) -> no "Днес" highlight
    expect(getTodayIndexInMenu(kg, parseLocalIsoDate("2026-12-16"))).toBe(-1);
  });
});

describe("PDF-only fallback detection and links", () => {
  it("detects structured vs PDF-only menus accurately", () => {
    expect(isPdfOnlyMenu(SAMPLE_STRUCTURED_MENU)).toBe(false);
    expect(isPdfOnlyMenu(SAMPLE_PDF_ONLY_MENU)).toBe(true);
    expect(hasAnyPdf(SAMPLE_PDF_ONLY_MENU)).toBe(true);
    expect(
      hasAnyPdf({ pdfKindergarten: undefined, pdfNursery: undefined })
    ).toBe(false);
  });

  it("builds download descriptors for attached Kindergarten and Nursery PDFs", () => {
    const links = getPdfLinksForMenu(SAMPLE_PDF_ONLY_MENU);
    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      unit: "kindergarten",
      label: "Детска градина",
      ageRange: "3–7 г.",
      url: SAMPLE_PDF_ONLY_MENU.pdfKindergarten,
    });
    expect(links[1]).toMatchObject({
      unit: "nursery",
      label: "Ясла",
      ageRange: "1–3 г.",
      url: SAMPLE_PDF_ONLY_MENU.pdfNursery,
    });

    const singleLinks = getPdfLinksForMenu({
      ...SAMPLE_PDF_ONLY_MENU,
      pdfNursery: undefined,
    });
    expect(singleLinks).toHaveLength(1);
    expect(singleLinks[0].unit).toBe("kindergarten");
  });
});

describe("allergen matching and nursery diff helpers", () => {
  it("matches single and multiple selected allergens in canonical order", () => {
    expect(getMatchingAllergens(["gluten", "dairy", "honey"], ["honey"])).toEqual([
      "honey",
    ]);
    expect(
      getMatchingAllergens(["gluten", "dairy", "honey"], ["honey", "gluten"])
    ).toEqual(["gluten", "honey"]);
    expect(mealHasSelectedAllergen(["gluten", "dairy"], ["fish", "nuts"])).toBe(
      false
    );
    expect(mealHasSelectedAllergen(["gluten", "dairy"], [])).toBe(false);
  });

  it("counts allergen hits across a day and across a full menu for both units", () => {
    const kg = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "kindergarten");
    const nu = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "nursery");

    // Thursday breakfast has honey in Kindergarten, but NOT in Nursery
    expect(countMatchingMealsInDay(kg.days[3], ["honey"])).toBe(1);
    expect(countMatchingMealsInMenu(kg.days, ["honey"])).toBe(1);
    expect(countMatchingMealsInDay(nu.days[3], ["honey"])).toBe(0);
    expect(countMatchingMealsInMenu(nu.days, ["honey"])).toBe(0);

    // Fish appears once (Wednesday lunch II) in both units
    expect(countMatchingMealsInMenu(kg.days, ["fish"])).toBe(1);
    expect(countMatchingMealsInMenu(kg.days, ["fish", "honey"])).toBe(2);
    expect(countMatchingMealsInMenu(nu.days, ["fish", "honey"])).toBe(1);
  });

  it("formats accessible Bulgarian allergen highlight summaries", () => {
    expect(formatAllergenHighlightSummary([])).toBe("");
    expect(formatAllergenHighlightSummary(["honey"])).toBe(
      "Маркирани ястия, съдържащи: мед"
    );
    expect(formatAllergenHighlightSummary(["honey"], 1)).toBe(
      "Маркирани ястия, съдържащи: мед (1 ястие за седмицата)."
    );
    expect(formatAllergenHighlightSummary(["fish", "gluten"], 4)).toBe(
      "Маркирани ястия, съдържащи: глутен, риба (4 ястия за седмицата)."
    );
    expect(formatAllergenHighlightSummary(["nuts"], 0)).toBe(
      "Маркирани ястия, съдържащи: ядки — няма съвпадения за тази седмица."
    );
  });

  it("counts nursery meal overrides and detects bread-note differences", () => {
    const kg = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "kindergarten");
    const nu = resolveMenuForUnit(SAMPLE_STRUCTURED_MENU, "nursery");

    expect(countNurseryDiffMeals(kg.days)).toBe(0);
    expect(countNurseryDiffMeals(nu.days)).toBe(1);
    expect(hasBreadNoteDiff(SAMPLE_STRUCTURED_MENU)).toBe(true);
    expect(
      hasBreadNoteDiff({
        breadNoteKindergarten: "Добруджа хляб",
        breadNoteNursery: "Добруджа хляб",
      })
    ).toBe(false);
  });
});

describe("week archive formatting", () => {
  it("preserves explicit weekLabel when non-empty", () => {
    expect(formatWeekArchiveLabel(SAMPLE_STRUCTURED_MENU)).toBe(
      "07.12 – 11.12.2026"
    );
  });

  it("formats same-year and cross-year week ranges when weekLabel is blank", () => {
    expect(
      formatWeekArchiveLabel({
        weekStart: "2026-11-30",
        weekEnd: "2026-12-04",
        weekLabel: "   ",
      })
    ).toBe("30.11 – 04.12.2026");

    expect(
      formatWeekArchiveLabel({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "",
      })
    ).toBe("28.12.2026 – 01.01.2027");
  });

  it("formats ISO dates into Bulgarian DD.MM.YYYY", () => {
    expect(formatIsoDateBg("2026-12-09")).toBe("09.12.2026");
    expect(formatIsoDateBg("invalid")).toBe("invalid");
  });
});
