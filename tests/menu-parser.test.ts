import { describe, expect, it } from "vitest";
import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  buildNurseryOverridesFromDays,
  extractAllergens,
  parseWordMenuTable,
  resolveMenuForUnit,
  splitBreakfastSnack,
} from "@/lib/menu-parser";
import type { WeeklyMenu } from "@/lib/types";

const REAL_DEC_2026_HEADER =
  "Ден\tЗакуска\tОбяд I\tОбяд II\tОбяд III\tСл. закуска";

const REAL_DEC_2026_KG_ROWS = [
  "Пон 07.12\tМакарони с масло и сирене; 10ч. Плод Био Портокал /глутен, мл. продукти/\tСупа от пилешко месо /глутен, мл. продукт, яйце/\tРизото със зеленчуци /глутен/\tПлод\tСандвич с масло и халва, Айрян /глутен, мл. продукти/",
  "Вт 08.12\tСандвич с масло, шарена сол и маслини, Чай с лимон; 10ч. Кисело мляко /глутен, мл. продукти, яйца/\tТаратор /глутен, кисело мляко/\tПуешко с булгур /глутен/\tПлод\tКисело мляко с бисквити /глутен, мл. продукти/",
  "Ср 09.12\tКорнфлейкс с прясно мляко; 10ч. Мандарина /глутен, прясно мляко/\tСупа от леща /глутен/\tРиба на фурна със задушен ориз и салата /глутен, мл. продукти, риба/\tПлод\tСандвич с масло и извара, Студен чай /глутен, мл. продукти/",
  "Чт 10.12\tСандвич с масло и мед, Чай с лимон; 10ч. Сирене /глутен, мл. продукти, мед/\tДоматена супа /глутен, мл. продукт, яйце/\tСвинско месо със зеле на фурна /глутен/\tПлод\tКифла, Айрян /глутен, мл. продукти, яйца/",
  "Пт 11.12\tБаничка, Чай с лимон; 10ч. Ябълка /глутен, мл. продукти, яйца/\tСупа от свинско месо /глутен, яйце, мл. продукти/\tБоб яхния, Кисела краставичка /глутен/\tПлод\tПудинг с ванилия /глутен, прясно мляко/",
];

const REAL_DEC_2026_NU_ROWS = REAL_DEC_2026_KG_ROWS.map((row, idx) =>
  idx === 3
    ? "Чт 10.12\tСандвич с масло и шарена сол, Чай с лимон; 10ч. Сирене /глутен, мл. продукти/\tДоматена супа /глутен, мл. продукт, яйце/\tСвинско месо със зеле на фурна /глутен/\tПлод\tКифла, Айрян /глутен, мл. продукти, яйца/"
    : row
);

describe("ALLERGEN_KEYS and ALLERGEN_LABELS", () => {
  it("exposes the 6 canonical allergen keys with Bulgarian labels", () => {
    expect(ALLERGEN_KEYS).toEqual([
      "gluten",
      "dairy",
      "egg",
      "fish",
      "honey",
      "nuts",
    ]);
    expect(ALLERGEN_LABELS).toEqual({
      gluten: "глутен",
      dairy: "млечни",
      egg: "яйце",
      fish: "риба",
      honey: "мед",
      nuts: "ядки",
    });
  });
});

describe("extractAllergens & splitBreakfastSnack", () => {
  it("extracts Bulgarian allergen phrases and strips slash blocks", () => {
    const result = extractAllergens(
      "Риба на фурна със задушен ориз и салата /глутен, мл. продукти, риба, ядки/"
    );
    expect(result.cleanText).toBe("Риба на фурна със задушен ориз и салата");
    expect(result.allergens).toEqual(["gluten", "dairy", "fish", "nuts"]);
  });

  it("handles кисело мляко, прясно мляко, яйца, мед variations", () => {
    expect(extractAllergens("Таратор /глутен, кисело мляко/").allergens).toEqual(
      ["gluten", "dairy"]
    );
    expect(
      extractAllergens("Сандвич с масло и мед /глутен, прясно мляко, мед/")
        .allergens
    ).toEqual(["gluten", "dairy", "honey"]);
    expect(extractAllergens("Кифла /глутен, яйца/").allergens).toEqual([
      "gluten",
      "egg",
    ]);
  });

  it("splits 10ч. and 10 ч. morning snack from breakfast cleanly", () => {
    expect(
      splitBreakfastSnack("Макарони с масло и сирене; 10ч. Плод Био Портокал")
    ).toEqual({
      text: "Макарони с масло и сирене",
      snack10: "Плод Био Портокал",
    });

    expect(
      splitBreakfastSnack("Баничка, Чай с лимон; 10 ч. Ябълка")
    ).toEqual({
      text: "Баничка, Чай с лимон",
      snack10: "Ябълка",
    });

    expect(splitBreakfastSnack("Попара със сирене")).toEqual({
      text: "Попара със сирене",
    });
  });
});

describe("parseWordMenuTable — real 07.12–11.12.2026 menu & validation", () => {
  it("parses the real 07.12–11.12.2026 Word table (with header row)", () => {
    const tsv = [REAL_DEC_2026_HEADER, ...REAL_DEC_2026_KG_ROWS].join("\n");
    const result = parseWordMenuTable(tsv);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.days).toHaveLength(5);
    expect(result.days.map((d) => d.dayKey)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
    ]);
    expect(result.days.map((d) => d.date)).toEqual([
      "07.12",
      "08.12",
      "09.12",
      "10.12",
      "11.12",
    ]);

    // Monday
    expect(result.days[0].breakfast).toEqual({
      text: "Макарони с масло и сирене",
      snack10: "Плод Био Портокал",
      allergens: ["gluten", "dairy"],
    });
    expect(result.days[0].lunchFirst).toEqual({
      text: "Супа от пилешко месо",
      allergens: ["gluten", "dairy", "egg"],
    });
    expect(result.days[0].lunchThird).toEqual({
      text: "Плод",
      allergens: [],
    });

    // Wednesday fish
    expect(result.days[2].lunchSecond).toEqual({
      text: "Риба на фурна със задушен ориз и салата",
      allergens: ["gluten", "dairy", "fish"],
    });

    // Thursday honey
    expect(result.days[3].breakfast).toEqual({
      text: "Сандвич с масло и мед, Чай с лимон",
      snack10: "Сирене",
      allergens: ["gluten", "dairy", "honey"],
    });

    // Friday
    expect(result.days[4].afternoonSnack).toEqual({
      text: "Пудинг с ванилия",
      allergens: ["gluten", "dairy"],
    });
  });

  it("parses a 5-row table without a header row and supports CRLF line endings", () => {
    const tsv = REAL_DEC_2026_KG_ROWS.join("\r\n");
    const result = parseWordMenuTable(tsv);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.days).toHaveLength(5);
      expect(result.days[0].dayLabel).toBe("Понеделник");
    }
  });

  it("returns exact Bulgarian cell-count error when row 4 has 5 cells instead of 6", () => {
    const brokenRows = [...REAL_DEC_2026_KG_ROWS];
    brokenRows[3] = brokenRows[3].split("\t").slice(0, 5).join("\t");
    const result = parseWordMenuTable(brokenRows.join("\n"));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain("Ред 4: 5 клетки вместо 6");
    }
  });

  it("returns Bulgarian error when row count is not 5 or input is empty", () => {
    const emptyRes = parseWordMenuTable("   \n  ");
    expect(emptyRes.ok).toBe(false);

    const fourRows = REAL_DEC_2026_KG_ROWS.slice(0, 4).join("\n");
    const shortRes = parseWordMenuTable(fourRows);
    expect(shortRes.ok).toBe(false);
    if (!shortRes.ok) {
      expect(shortRes.errors[0]).toContain("4 реда вместо 5");
    }
  });
});

describe("resolveMenuForUnit & buildNurseryOverridesFromDays", () => {
  it("auto-diffs Nursery table against Kindergarten and resolves Ясла inheritance", () => {
    const kgParsed = parseWordMenuTable(REAL_DEC_2026_KG_ROWS.join("\n"));
    const nuParsed = parseWordMenuTable(REAL_DEC_2026_NU_ROWS.join("\n"));
    expect(kgParsed.ok && nuParsed.ok).toBe(true);
    if (!kgParsed.ok || !nuParsed.ok) return;

    const mergedDays = buildNurseryOverridesFromDays(
      kgParsed.days,
      nuParsed.days
    );

    // Only Thursday (index 3) differs between Kindergarten and Nursery
    expect(mergedDays[0].nurseryOverride).toBeUndefined();
    expect(mergedDays[1].nurseryOverride).toBeUndefined();
    expect(mergedDays[2].nurseryOverride).toBeUndefined();
    expect(mergedDays[3].nurseryOverride?.breakfast).toEqual({
      text: "Сандвич с масло и шарена сол, Чай с лимон",
      snack10: undefined,
      allergens: ["gluten", "dairy"],
    });
    expect(mergedDays[4].nurseryOverride).toBeUndefined();

    const menu: WeeklyMenu = {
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
      days: mergedDays,
    };

    const kgResolved = resolveMenuForUnit(menu, "kindergarten");
    expect(kgResolved.breadNote).toBe(menu.breadNoteKindergarten);
    expect(kgResolved.pdfUrl).toBe(menu.pdfKindergarten);
    expect(kgResolved.days[3].breakfast.text).toBe(
      "Сандвич с масло и мед, Чай с лимон"
    );
    expect(kgResolved.days[3].breakfast.allergens).toContain("honey");
    expect(kgResolved.days[3].breakfast.isNurseryDiff).toBe(false);
    expect(kgResolved.days[3].hasNurseryDiff).toBe(false);

    const nuResolved = resolveMenuForUnit(menu, "nursery");
    expect(nuResolved.breadNote).toBe(menu.breadNoteNursery);
    expect(nuResolved.pdfUrl).toBe(menu.pdfNursery);

    // Monday inherits Kindergarten verbatim
    expect(nuResolved.days[0].breakfast.text).toBe(
      "Макарони с масло и сирене"
    );
    expect(nuResolved.days[0].breakfast.isNurseryDiff).toBe(false);
    expect(nuResolved.days[0].hasNurseryDiff).toBe(false);

    // Thursday breakfast overrides text & allergens (no honey!), inherits snack10
    expect(nuResolved.days[3].breakfast).toEqual({
      text: "Сандвич с масло и шарена сол, Чай с лимон",
      snack10: "Сирене",
      allergens: ["gluten", "dairy"],
      isNurseryDiff: true,
    });
    expect(nuResolved.days[3].lunchFirst.isNurseryDiff).toBe(false);
    expect(nuResolved.days[3].hasNurseryDiff).toBe(true);
  });

  it("supports Nursery clearing all allergens (e.g. мед removed -> allergens: []) and clearing snack10", () => {
    const kgParsed = parseWordMenuTable(REAL_DEC_2026_KG_ROWS.join("\n"));
    expect(kgParsed.ok).toBe(true);
    if (!kgParsed.ok) return;

    // Modify Thursday Kindergarten breakfast to have ONLY honey allergen, and Nursery removes honey + removes snack10
    const kgDays = kgParsed.days.map((d, idx) =>
      idx === 3
        ? {
            ...d,
            breakfast: {
              text: "Билков чай с мед",
              snack10: "Сирене",
              allergens: ["honey" as const],
            },
          }
        : d
    );

    const nuDays = kgDays.map((d, idx) =>
      idx === 3
        ? {
            ...d,
            breakfast: {
              text: "Билков чай с мед",
              allergens: [],
            },
          }
        : d
    );

    const merged = buildNurseryOverridesFromDays(kgDays, nuDays);
    expect(merged[3].nurseryOverride?.breakfast?.clearAllergens).toBe(true);
    expect(merged[3].nurseryOverride?.breakfast?.allergens).toEqual([]);
    expect(merged[3].nurseryOverride?.breakfast?.clearSnack10).toBe(true);

    const menu: WeeklyMenu = {
      slug: "2026-12-07",
      weekStart: "2026-12-07",
      weekEnd: "2026-12-11",
      weekLabel: "07.12 – 11.12.2026",
      published: true,
      breadNoteKindergarten: "",
      breadNoteNursery: "",
      days: merged,
    };

    const nuResolved = resolveMenuForUnit(menu, "nursery");
    expect(nuResolved.days[3].breakfast.allergens).toEqual([]);
    expect(nuResolved.days[3].breakfast.snack10).toBeUndefined();
    expect(nuResolved.days[3].breakfast.isNurseryDiff).toBe(true);

    // Also verify explicit allergens: [] override (without clearAllergens flag) clears Kindergarten allergens
    const manualMenu: WeeklyMenu = {
      ...menu,
      days: kgDays.map((d, idx) =>
        idx === 3
          ? {
              ...d,
              nurseryOverride: {
                breakfast: {
                  allergens: [],
                },
              },
            }
          : d
      ),
    };
    const manualResolved = resolveMenuForUnit(manualMenu, "nursery");
    expect(manualResolved.days[3].breakfast.allergens).toEqual([]);
    expect(manualResolved.days[3].breakfast.isNurseryDiff).toBe(true);
  });

  it("does not throw when diffing against partial/empty live TinaCMS existingDays", () => {
    const nuParsed = parseWordMenuTable(REAL_DEC_2026_NU_ROWS.join("\n"));
    expect(nuParsed.ok).toBe(true);
    if (!nuParsed.ok) return;

    const partialLiveDays = [
      {},
      { dayKey: "tue" as const, breakfast: { text: "Попара" } },
      { dayKey: "wed" as const, breakfast: undefined, lunchFirst: undefined },
      null,
      undefined,
    ];

    expect(() =>
      buildNurseryOverridesFromDays(partialLiveDays, nuParsed.days)
    ).not.toThrow();

    const merged = buildNurseryOverridesFromDays(partialLiveDays, nuParsed.days);
    expect(merged).toHaveLength(5);
    expect(merged[0].nurseryOverride?.breakfast?.text).toBe(
      nuParsed.days[0].breakfast.text
    );
    expect(merged[3].dayKey).toBe("thu");
  });
});
