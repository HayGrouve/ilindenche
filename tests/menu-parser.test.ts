import { describe, expect, it } from "vitest";
import {
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  buildNurseryOverridesFromDays,
  extractAllergens,
  getNurseryDifferenceDays,
  parseWordMenuTable,
  resolveMenuForUnit,
  splitBreakfastSnack,
} from "@/lib/menu-parser";
import type { WeeklyMenu } from "@/lib/types";
import {
  deriveWeekFromStart,
  getDefaultWeeklyMenuItem,
  inferWeekRangeFromDays,
  normalizeWeeklyMenuDays,
} from "../tina/fields/menu-defaults";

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
  it("exposes the 14 EU allergens plus honey with Bulgarian labels", () => {
    expect(ALLERGEN_KEYS).toEqual([
      "gluten",
      "dairy",
      "egg",
      "fish",
      "honey",
      "nuts",
      "peanuts",
      "soy",
      "sesame",
      "celery",
      "mustard",
      "crustaceans",
      "molluscs",
      "lupin",
      "sulphites",
    ]);
    expect(ALLERGEN_LABELS).toEqual({
      gluten: "глутен",
      dairy: "млечни",
      egg: "яйце",
      fish: "риба",
      honey: "мед",
      nuts: "ядки",
      peanuts: "фъстъци",
      soy: "соя",
      sesame: "сусам",
      celery: "целина",
      mustard: "синап",
      crustaceans: "ракообразни",
      molluscs: "мекотели",
      lupin: "лупина",
      sulphites: "сулфити",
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

describe("extractAllergens — 14 EU allergens and unknown words", () => {
  it.each([
    ["глутен", ["gluten"]],
    ["зърнени култури, съдържащи глутен", ["gluten"]],
    ["мл.продукти", ["dairy"]],
    ["млечен продукт", ["dairy"]],
    ["яйца и яйчни продукти", ["egg"]],
    ["мед", ["honey"]],
    ["ядки", ["nuts"]],
    ["шамфъстък", ["nuts"]],
    ["фъстъци", ["peanuts"]],
    ["фъстъчено масло", ["peanuts"]],
    ["соя", ["soy"]],
    ["соево мляко", ["soy"]],
    ["сусам", ["sesame"]],
    ["тахан", ["sesame"]],
    ["целина", ["celery"]],
    ["керевиз", ["celery"]],
    ["синап", ["mustard"]],
    ["горчица", ["mustard"]],
    ["ракообразни", ["crustaceans"]],
    ["скариди", ["crustaceans"]],
    ["мекотели", ["molluscs"]],
    ["миди", ["molluscs"]],
    ["лупина", ["lupin"]],
    ["сулфити", ["sulphites"]],
    ["серен диоксид и сулфити", ["sulphites"]],
    ["овесени ядки", ["gluten"]],
  ])("reads /%s/", (phrase, expected) => {
    const result = extractAllergens(`Ястие /${phrase}/`);
    expect(result.allergens).toEqual(expected);
    expect(result.cleanText).toBe("Ястие");
    expect(result.unrecognized).toEqual([]);
  });

  it("reports words it does not know and keeps the ones it does", () => {
    expect(extractAllergens("Кифла /глутн, яйца/")).toEqual({
      cleanText: "Кифла",
      allergens: ["egg"],
      unrecognized: ["глутн"],
    });
    expect(extractAllergens("Супа /целнина/")).toEqual({
      cleanText: "Супа /целнина/",
      allergens: [],
      unrecognized: ["целнина"],
    });
  });

  it("reports an allergen list with a missing closing slash", () => {
    expect(
      extractAllergens("Сандвич /глутен/; 10ч. Сирене /мл. продукти")
    ).toMatchObject({
      allergens: ["gluten"],
      unrecognized: ["/мл. продукти"],
    });
  });

  it("leaves ordinary slashes alone", () => {
    expect(extractAllergens("Сирене и/или извара /мл. продукти/")).toEqual({
      cleanText: "Сирене и/или извара",
      allergens: ["dairy"],
      unrecognized: [],
    });
    expect(extractAllergens("1/2 филия с 1/2 яйце /глутен, яйце/")).toEqual({
      cleanText: "1/2 филия с 1/2 яйце",
      allergens: ["gluten", "egg"],
      unrecognized: [],
    });
  });

  it("keeps ingredients between slashes in the dish (real 14.12.2026 cells)", () => {
    expect(
      extractAllergens(
        "Сандвич с „Рудолф“ /масло, шунка,маслини,краст. Чай с Лимон /глутен, мл.продукти/ 10ч.Плод Мандарина"
      )
    ).toEqual({
      cleanText:
        "Сандвич с „Рудолф“ /масло, шунка,маслини,краст. Чай с Лимон 10ч.Плод Мандарина",
      allergens: ["gluten", "dairy"],
      unrecognized: [],
    });
    expect(
      extractAllergens(
        "„Коледна магия в чиния“ / Кюфтета на Фурна Картофено Пюре и Краставица/ /глутен,яйце,мл.продукти/"
      )
    ).toEqual({
      cleanText:
        "„Коледна магия в чиния“ / Кюфтета на Фурна Картофено Пюре и Краставица/",
      allergens: ["gluten", "dairy", "egg"],
      unrecognized: [],
    });
  });
});

describe("parseWordMenuTable — allergen warnings", () => {
  const warningsFor = (rows: string[], unit?: "kindergarten" | "nursery") => {
    const result = parseWordMenuTable(rows.join("\n"), unit);
    if (!result.ok) throw new Error(result.errors.join("; "));
    return result.warnings;
  };

  it("has nothing to say about a clean menu, plain fruit included", () => {
    expect(warningsFor(REAL_DEC_2026_KG_ROWS)).toEqual([]);
    expect(warningsFor(REAL_DEC_2026_NU_ROWS)).toEqual([]);
  });

  it("finds the mistakes in the kitchen's real 14.12–18.12.2026 table", () => {
    expect(
      warningsFor([
        "Понеделник 14.12.2026\tСандвич с „Рудолф“ /масло, шунка,маслини,краст. Чай с Лимон /глутен, мл.продукти/ 10ч.Плод Мандарина\tТаратор /глутен,кисело мляко/\t„Коледна магия в чиния“ / Кюфтета на Фурна Картофено Пюре и Краставица/ /глутен,яйце,мл.продукти/\tПлод\tБисквитена Торта Натурален Сок /глутен, млецни продукти/",
        "Вторник 15.12.2026\tМакарони с Масло и Сирене 10ч Био Прясно Мляко /глутен, мл.продукти/\tЗеленчукова Супа /глутен,яйце,мл.продукти/\tПуешко Фрикасе Кисели краставички /глутен,яйце,мл.продукти/\tПлод- Банани\tСандвич с Масло и Шипков Мармалад Чай /глутен, млечни продукти/",
        "Сряда 16.12.2026г.\tКорнфлейкс с Прясно Мляко 10ч. Плод-Ябълка /глутен, прясно мляко/\tСупа от Риба /глутен,яйце,мл.продукти/\tЗелен Фасул Яхния Кисело Мляко /глутен, кисело мляко/\tПлод\tСандвич с Млечен Пастет Чай /глутен, млечни продукти/",
        "Четвъртък 17.12.2026\tСолен Кекс 10ч.Плод-Кисело Мляко /глутен,млечни продукти/\tСупа Борш /глутен,яйце,мл.продукти/\tМусака от Мляно Месо и Картофи /глутен/\tПлод- Банани\tМляко с Ориз /глутен, прясно мляко/",
        "Петък 18.12.2026\tСандвич с Шопски Пастет Чай с Лимон 10ч.Плод-Сирене /глутен,мл.продукти, яйца/\tДоматена Супа /глутен,яйце,мл.продукти/\tСпагети с Доматен Сос,Сирене и Кашкавал глутен/\tПлод- Мандарини\tКозунак Айрян /глутен, мл.продукти, яйца/",
      ])
    ).toEqual([
      "Понеделник, Следобедна закуска: не разпознахме „млецни продукти“ като алерген. Проверете правописа и наклонените черти.",
      "Сряда, Обяд I: в „Супа от Риба“ се споменава алерген, който не е отбелязан: риба.",
      "Петък, Обяд II: няма отбелязани алергени за „Спагети с Доматен Сос,Сирене и Кашкавал глутен/“. Споменават се: глутен, млечни.",
    ]);
  });

  const warningsForDish = (dish: string) => {
    const rows = [...REAL_DEC_2026_KG_ROWS];
    rows[4] = `Пт 11.12\tЧай /глутен/\tСупа /глутен/\t${dish}\tПлод\tКифла /глутен/`;
    return warningsFor(rows);
  };

  it("warns when a dish names an allergen that is not marked, and never marks it", () => {
    expect(
      warningsForDish("Спагети с доматен сос, сирене и кашкавал /глутен/")
    ).toEqual([
      "Петък, Обяд II: в „Спагети с доматен сос, сирене и кашкавал“ се споменава алерген, който не е отбелязан: млечни.",
    ]);
    expect(warningsForDish("Риба с яйчен сос /глутен/")).toEqual([
      "Петък, Обяд II: в „Риба с яйчен сос“ се споменават алергени, които не са отбелязани: яйце, риба.",
    ]);

    const parsed = parseWordMenuTable(
      [
        ...REAL_DEC_2026_KG_ROWS.slice(0, 4),
        "Пт 11.12\tЧай\tСупа от риба /глутен/\tРиба\tПлод\tПлод",
      ].join("\n")
    );
    expect(parsed.ok && parsed.days[4].lunchFirst.allergens).toEqual(["gluten"]);
    expect(parsed.ok && parsed.days[4].lunchSecond.allergens).toEqual([]);
  });

  it("knows the everyday words for an allergen, in names and never in marks", () => {
    for (const [dish, label] of [
      ["Зеленчукова супа със сметана", "млечни"],
      ["Филийка с масълце", "млечни"],
      ["Макарони със сиренце", "млечни"],
      ["Йогурт с плод", "млечни"],
      ["Домати с моцарела", "млечни"],
      ["Питка с айран", "млечни"],
      ["Маслени бисквити", "млечни"],
      ["Меденки", "мед"],
      ["Медена питка", "мед"],
      ["Омлет с чушки", "яйце"],
      ["Хек на фурна", "риба"],
      ["Паламуд на скара", "риба"],
      ["Макарони с бешамел", "млечни"],
      ["Картофена салата с майонеза", "яйце"],
    ]) {
      expect(warningsForDish(`${dish} /глутен/`), dish).toEqual([
        `Петък, Обяд II: в „${dish}“ се споменава алерген, който не е отбелязан: ${label}.`,
      ]);
    }
    expect(warningsForDish("Пълнозърнест сандвич /целина/")).toEqual([
      "Петък, Обяд II: в „Пълнозърнест сандвич“ се споменава алерген, който не е отбелязан: глутен.",
    ]);
    // Between the slashes these words stay a question for the editor.
    expect(extractAllergens("Крем супа /сметана/")).toMatchObject({
      allergens: [],
      unrecognized: ["сметана"],
    });
  });

  it("does not mistake other words for a missing allergen", () => {
    for (const dish of [
      "Крем супа без сметана /глутен/",
      "Плодов крем без кисело мляко /глутен/",
      "Паста със соева сметана /глутен, соя/",
      "Мюсли с кокосов йогурт /глутен/",
      "Соево кисело мляко с плод /соя/",
      "Питка с растително сирене и веган кашкавал /глутен/",
      "Бисквити с какаово масло /глутен/",
      "Гриби с картофи /глутен/",
      "Изварени картофи /глутен/",
      "Обезмаслен бульон /глутен/",
      "Пълнозърнест ориз със зеленчуци /целина/",
      "Медальони от пуешко /глутен/",
      "Салата с маслини и маслинова паста /глутен/",
      "Овесени ядки с кокосово мляко /глутен/",
      "Зеленчуци със слънчогледово масло и маслини /глутен/",
      "Мусака от мляно месо /глутен/",
      "Кекс без мляко и без яйца /глутен/",
      "Безмлечен крем /глутен/",
      "Пържени картофи с кокосови стръжки /глутен/",
    ]) {
      expect(warningsForDish(dish), dish).toEqual([]);
    }
  });

  it("warns about an empty cell in the Ясла table only", () => {
    const rows = [...REAL_DEC_2026_NU_ROWS];
    rows[0] = "Пон 07.12\tМакарони /глутен/\t\tРизото /глутен/\tПлод\tПлод";
    expect(warningsFor(rows)).toEqual([]);
    expect(warningsFor(rows, "nursery")).toEqual([
      "Понеделник, Обяд I: клетката за Ясла е празна. За Ясла ще се покаже ястието от Детска градина с неговите алергени.",
    ]);
  });

  it("warns about a dash in the Ясла table and keeps it as written", () => {
    const rows = [...REAL_DEC_2026_NU_ROWS];
    rows[0] = "Пон 07.12\tМакарони /глутен/\t–\tРизото /глутен/\tПлод\tПлод";
    expect(warningsFor(rows)).toEqual([]);
    expect(warningsFor(rows, "nursery")).toEqual([
      "Понеделник, Обяд I: в клетката за Ясла има само тире. За Ясла ще се покаже „–“ без алергени. Ако ястието е същото като за Детска градина, оставете клетката празна.",
    ]);
  });

  it("warns about fruit served with something else, but not about empty cells", () => {
    const rows = [...REAL_DEC_2026_KG_ROWS];
    rows[0] = "Пон 07.12\t—\t\tРизото /глутен/\tПлод – кисело мляко\tПлод";
    expect(warningsFor(rows)).toEqual([
      "Понеделник, Обяд III: няма отбелязани алергени за „Плод – кисело мляко“. Споменават се: млечни.",
    ]);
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

  it("keeps the empty last days of a short week copied from Word", () => {
    // A holiday week: the kitchen leaves Thursday and Friday blank, and Word
    // copies their rows as the day cell followed by five empty cells.
    const tsv = [
      REAL_DEC_2026_HEADER,
      ...REAL_DEC_2026_KG_ROWS.slice(0, 3),
      '"Четвъртък\n24.12.2026"\t\t\t\t\t',
      '"Петък\n25.12.2026"\t\t\t\t\t',
    ].join("\r\n") + "\r\n";

    const result = parseWordMenuTable(tsv);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.days.map((day) => day.date)).toEqual([
        "07.12",
        "08.12",
        "09.12",
        "24.12.2026",
        "25.12.2026",
      ]);
      expect(result.days[4].lunchSecond).toEqual({ text: "", allergens: [] });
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

  it("treats an empty Ясла cell as no difference, not as a dish without allergens", () => {
    const table = (dish: string) =>
      parseWordMenuTable(
        [
          `Пон 07.12\t${dish}\t${dish}\tРизото /глутен/\tПлод\t${dish}`,
          ...REAL_DEC_2026_KG_ROWS.slice(1),
        ].join("\n")
      );
    const kg = table("Крем с орехи /глутен, ядки/");
    const empty = table("");
    const written = table("Крем с орехи");
    if (!kg.ok || !empty.ok || !written.ok) throw new Error("invalid fixture");

    expect(
      buildNurseryOverridesFromDays(kg.days, empty.days)[0].nurseryOverride
    ).toBeUndefined();

    // A written dish without allergens is still a deliberate difference.
    const cleared = buildNurseryOverridesFromDays(kg.days, written.days)[0];
    expect(cleared.nurseryOverride?.breakfast?.clearAllergens).toBe(true);
    expect(cleared.nurseryOverride?.lunchFirst?.clearAllergens).toBe(true);
  });

  it("names the days whose Ясла differences a new Детска градина table removes", () => {
    const kg = parseWordMenuTable(REAL_DEC_2026_KG_ROWS.join("\n"));
    const nu = parseWordMenuTable(REAL_DEC_2026_NU_ROWS.join("\n"));
    if (!kg.ok || !nu.ok) throw new Error("invalid fixture");

    expect(getNurseryDifferenceDays(kg.days)).toEqual([]);
    expect(
      getNurseryDifferenceDays(buildNurseryOverridesFromDays(kg.days, nu.days))
    ).toEqual(["Четвъртък"]);
    // Empty objects left by the form are not differences.
    expect(
      getNurseryDifferenceDays([
        null,
        { dayKey: "mon", nurseryOverride: {} },
        { dayKey: "tue", nurseryOverride: { breakfast: { text: " " } } },
        { dayKey: "wed", nurseryOverride: { lunchFirst: { clearAllergens: true } } },
        { dayKey: "thu", nurseryOverride: { lunchThird: { allergens: ["dairy"] } } },
      ])
    ).toEqual(["Сряда", "Четвъртък"]);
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

describe("tina/fields/menu-defaults", () => {
  describe("getDefaultWeeklyMenuItem", () => {
    it("computes current Monday–Friday for weekdays (Mon, Wed, Fri) and leaves the bread notes empty", () => {
      const expected = {
        weekStart: "2026-12-07",
        weekEnd: "2026-12-11",
        weekLabel: "07.12 – 11.12.2026",
      };

      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 7, 9, 0))).toEqual(
        expected
      ); // Monday
      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 9, 14, 30))).toEqual(
        expected
      ); // Wednesday
      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 11, 18, 0))).toEqual(
        expected
      ); // Friday
    });

    it("handles cross-month weeks cleanly", () => {
      expect(getDefaultWeeklyMenuItem(new Date(2026, 5, 30, 10, 0))).toEqual({
        weekStart: "2026-06-29",
        weekEnd: "2026-07-03",
        weekLabel: "29.06 – 03.07.2026",
      });
    });

    it("advances to upcoming Monday–Friday on Saturday and Sunday", () => {
      const expected = {
        weekStart: "2026-12-14",
        weekEnd: "2026-12-18",
        weekLabel: "14.12 – 18.12.2026",
      };

      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 12, 10, 0))).toEqual(
        expected
      ); // Saturday
      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 13, 21, 0))).toEqual(
        expected
      ); // Sunday
    });

    it("skips to the first week without a menu", () => {
      const monday = new Date(2026, 11, 21, 9, 0);
      // This week already has a menu: the form opens on next week.
      expect(
        getDefaultWeeklyMenuItem(monday, [
          { weekStart: "2026-12-14" },
          { weekStart: "2026-12-21T00:00:00.000Z" },
        ])
      ).toEqual({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "28.12 – 01.01.2027",
      });
      // Next week too (a menu saved for Tuesday counts for its week).
      expect(
        getDefaultWeeklyMenuItem(monday, [
          { weekStart: "2026-12-21" },
          { weekStart: "2026-12-29" },
        ]).weekStart
      ).toBe("2027-01-04");
      // Only older menus: this week is still free.
      expect(
        getDefaultWeeklyMenuItem(monday, [{ weekStart: "2026-12-14" }]).weekStart
      ).toBe("2026-12-21");
      // On Saturday the upcoming week counts, the past one does not.
      expect(
        getDefaultWeeklyMenuItem(new Date(2026, 11, 26, 10, 0), [
          { weekStart: "2026-12-21" },
          { weekStart: "2026-12-28" },
        ]).weekStart
      ).toBe("2027-01-04");
    });

    it("uses Friday's year in weekLabel across a Dec->Jan year boundary", () => {
      expect(getDefaultWeeklyMenuItem(new Date(2026, 11, 26, 12, 0))).toEqual({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "28.12 – 01.01.2027",
      });
    });
  });

  describe("deriveWeekFromStart", () => {
    const days = [
      { dayKey: "mon", date: "14.12", breakfast: { text: "Мляко" } },
      { dayKey: "wed", date: "16.12" },
      { dayKey: "fri", date: "18.12" },
      { date: "?" },
    ];

    it("moves Friday, the period and the day dates with a new Monday", () => {
      expect(deriveWeekFromStart("2026-12-28T00:00:00.000Z", days)).toEqual({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "28.12 – 01.01.2027",
        days: [
          { dayKey: "mon", date: "28.12", breakfast: { text: "Мляко" } },
          { dayKey: "wed", date: "30.12" },
          { dayKey: "fri", date: "01.01" },
          { date: "?" },
        ],
      });
    });

    it("keeps Friday for a week that starts on Tuesday", () => {
      const derived = deriveWeekFromStart("2026-12-15", days);
      expect(derived?.weekEnd).toBe("2026-12-18");
      expect(derived?.weekLabel).toBe("15.12 – 18.12.2026");
      expect(derived?.days[0].date).toBe("14.12");
    });

    it("leaves a weekend or unreadable date alone", () => {
      expect(deriveWeekFromStart("2026-12-19", days)).toBeUndefined();
      expect(deriveWeekFromStart("", days)).toBeUndefined();
    });
  });

  describe("inferWeekRangeFromDays", () => {
    it("infers same-month range from parsed Word menu days", () => {
      const parsed = parseWordMenuTable(REAL_DEC_2026_KG_ROWS.join("\n"));
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;

      expect(
        inferWeekRangeFromDays(parsed.days, new Date(2026, 11, 6, 12, 0))
      ).toEqual({
        weekStart: "2026-12-07",
        weekEnd: "2026-12-11",
        weekLabel: "07.12 – 11.12.2026",
      });
    });

    it("infers cross-month range cleanly", () => {
      expect(
        inferWeekRangeFromDays(
          [{ date: "29.06" }, { date: "30.06" }, { date: "03.07" }],
          new Date(2026, 5, 25, 12, 0)
        )
      ).toEqual({
        weekStart: "2026-06-29",
        weekEnd: "2026-07-03",
        weekLabel: "29.06 – 03.07.2026",
      });
    });

    it("infers cross-year Dec->Jan weeks both before and after New Year", () => {
      const decToJanDays = [{ date: "28.12" }, { date: "01.01" }];

      expect(
        inferWeekRangeFromDays(decToJanDays, new Date(2026, 11, 20, 12, 0))
      ).toEqual({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "28.12 – 01.01.2027",
      });

      expect(
        inferWeekRangeFromDays(decToJanDays, new Date(2027, 0, 2, 12, 0))
      ).toEqual({
        weekStart: "2026-12-28",
        weekEnd: "2027-01-01",
        weekLabel: "28.12 – 01.01.2027",
      });
    });

    it("infers next year when pasting early January dates in late December", () => {
      expect(
        inferWeekRangeFromDays(
          [{ date: "04.01" }, { date: "08.01" }],
          new Date(2026, 11, 28, 12, 0)
        )
      ).toEqual({
        weekStart: "2027-01-04",
        weekEnd: "2027-01-08",
        weekLabel: "04.01 – 08.01.2027",
      });
    });

    it("respects explicit 4-digit and 2-digit years regardless of referenceDate", () => {
      const distantRef = new Date(2025, 4, 1, 12, 0);

      expect(
        inferWeekRangeFromDays(
          [{ date: "14.12.2026" }, { date: "18.12.2026" }],
          distantRef
        )
      ).toEqual({
        weekStart: "2026-12-14",
        weekEnd: "2026-12-18",
        weekLabel: "14.12 – 18.12.2026",
      });

      expect(
        inferWeekRangeFromDays(
          [{ date: "14.12.26" }, { date: "18.12.26" }],
          distantRef
        )
      ).toEqual({
        weekStart: "2026-12-14",
        weekEnd: "2026-12-18",
        weekLabel: "14.12 – 18.12.2026",
      });
    });

    it("returns null for invalid, impossible, missing, or inverted dates", () => {
      const ref = new Date(2026, 11, 9, 12, 0);

      expect(inferWeekRangeFromDays([], ref)).toBeNull();
      expect(
        inferWeekRangeFromDays([{ date: "31.02" }, { date: "04.03" }], ref)
      ).toBeNull();
      expect(
        inferWeekRangeFromDays(
          [{ date: "29.02.2026" }, { date: "04.03.2026" }],
          ref
        )
      ).toBeNull();
      expect(
        inferWeekRangeFromDays([{ date: "15.13" }, { date: "19.13" }], ref)
      ).toBeNull();
      expect(
        inferWeekRangeFromDays([{ date: "Пон" }, { date: "Пт" }], ref)
      ).toBeNull();
      expect(
        inferWeekRangeFromDays([{ date: undefined }, { date: "18.12" }], ref)
      ).toBeNull();
      expect(
        inferWeekRangeFromDays(
          [{ date: "18.12.2026" }, { date: "14.12.2026" }],
          ref
        )
      ).toBeNull();
    });
  });

  describe("normalizeWeeklyMenuDays", () => {
    it("fills missing and resyncs mismatched dayLabel/shortLabel from dayKey", () => {
      const input = [
        { dayKey: "mon", date: "14.12" },
        {
          dayKey: "tue",
          dayLabel: "Понеделник",
          shortLabel: "Пон",
          date: "15.12",
        },
        { dayKey: "wed", dayLabel: "", shortLabel: "", date: "16.12" },
        { dayKey: "thu", date: "17.12" },
        { dayKey: "fri", dayLabel: "Стар етикет", shortLabel: "Х", date: "18.12" },
      ];

      const result = normalizeWeeklyMenuDays(input);
      expect(result).toEqual([
        { dayKey: "mon", dayLabel: "Понеделник", shortLabel: "Пон", date: "14.12" },
        { dayKey: "tue", dayLabel: "Вторник", shortLabel: "Вт", date: "15.12" },
        { dayKey: "wed", dayLabel: "Сряда", shortLabel: "Ср", date: "16.12" },
        { dayKey: "thu", dayLabel: "Четвъртък", shortLabel: "Чт", date: "17.12" },
        { dayKey: "fri", dayLabel: "Петък", shortLabel: "Пт", date: "18.12" },
      ]);
      // Does not mutate caller's input objects
      expect(input[0]).toEqual({ dayKey: "mon", date: "14.12" });
    });

    it("handles undefined and unknown dayKeys safely", () => {
      expect(normalizeWeeklyMenuDays(undefined)).toEqual([]);
      expect(
        normalizeWeeklyMenuDays(
          null as unknown as ReadonlyArray<{ dayKey?: string }> | undefined
        )
      ).toEqual([]);
      expect(
        normalizeWeeklyMenuDays([
          { dayKey: "sat", dayLabel: "Събота", shortLabel: "Сб" },
          { dayLabel: "Без код" },
        ])
      ).toEqual([
        { dayKey: "sat", dayLabel: "Събота", shortLabel: "Сб" },
        { dayLabel: "Без код" },
      ]);
    });
  });
});
