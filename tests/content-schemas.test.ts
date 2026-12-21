import { describe, expect, it } from "vitest";
import {
  announcementConfigSchema,
  closureSchema,
  documentFileSchema,
  eventFrontmatterSchema,
  siteSettingsSchema,
  staticPageFrontmatterSchema,
  weeklyMenuDaySchema,
  weeklyMenuFileSchema,
} from "@/lib/types";
import { SITE_SETTINGS_FIXTURE } from "./fixtures/site-settings";

interface Parser {
  safeParse(value: unknown): {
    success: boolean;
    error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] };
  };
}

const problemsOf = (schema: Parser, value: unknown) =>
  (schema.safeParse(value).error?.issues ?? []).map(
    ({ path, message }) => `${path.join(".")}: ${message}`
  );

const DAY = { dayKey: "thu", dayLabel: "Четвъртък", shortLabel: "Чт", date: "24.12" };
const MENU = {
  weekStart: "2026-12-21",
  weekEnd: "2026-12-25",
  weekLabel: "21.12 – 25.12.2026",
};
const DOCUMENT = { title: "Бланка", category: "blanki", publishedDate: "2026-12-01" };
const EVENT = { title: "Празник", date: "2026-12-18", summary: "Кратко." };

describe("content that staff leave out", () => {
  it("fills in empty meals on a closed day", () => {
    const meal = { text: "", allergens: [] };
    expect(weeklyMenuDaySchema.parse(DAY)).toMatchObject({
      breakfast: meal,
      lunchFirst: meal,
      lunchSecond: meal,
      lunchThird: meal,
      afternoonSnack: meal,
    });
  });

  it("accepts records without the optional choices", () => {
    expect(announcementConfigSchema.parse({})).toMatchObject({
      active: false,
      kind: "urgent",
      message: "",
    });
    expect(
      closureSchema.parse({ from: "2026-12-24", reason: "Коледа" }).building
    ).toBe("both");
    const event = eventFrontmatterSchema.parse(EVENT);
    expect(event.building).toBeUndefined();
    expect(event.isParentMeeting).toBe(false);
    expect(
      siteSettingsSchema.parse({
        ...SITE_SETTINGS_FIXTURE,
        specialists: [{ name: "Име", role: "Логопед" }],
        closures: null,
      })
    ).toMatchObject({ specialists: [{ name: "Име" }], closures: [] });
  });

  it("gives a page without photos an empty gallery", () => {
    expect(staticPageFrontmatterSchema.parse({ title: "Страница" }).gallery).toEqual([]);
    expect(
      staticPageFrontmatterSchema.parse({ title: "Страница", gallery: null }).gallery
    ).toEqual([]);
    expect(
      staticPageFrontmatterSchema.parse({
        title: "Страница",
        gallery: [{ src: "https://media.ilindenche.net/pages/x/01.jpg" }],
      }).gallery
    ).toEqual([{ src: "https://media.ilindenche.net/pages/x/01.jpg" }]);
  });
});

describe("refused content, with the message for the build log", () => {
  it("a date in another form", () => {
    const message = "Датата трябва да е във формат YYYY-MM-DD";
    expect(
      problemsOf(weeklyMenuFileSchema, { ...MENU, weekStart: "21.12.2026" })
    ).toEqual([`weekStart: ${message}`]);
    expect(problemsOf(eventFrontmatterSchema, { ...EVENT, date: "" })).toEqual([
      `date: ${message}`,
    ]);
  });

  it("a document that shows nothing, or with an unsafe address", () => {
    expect(problemsOf(documentFileSchema, DOCUMENT)).toEqual([
      ": Документ без качен файл (file) и без външен адрес (externalUrl) трябва да има кратко пояснение (description)",
    ]);
    expect(
      problemsOf(documentFileSchema, {
        ...DOCUMENT,
        file: "//example.bg/a.pdf",
        externalUrl: "ftp://example.bg",
      })
    ).toEqual([
      "file: Адресът на документа трябва да е https://, http:// или локален път /...",
      "externalUrl: Външният адрес трябва да започва с https:// или http://",
    ]);
  });

  it("a closure without a first day and a map address of another kind", () => {
    expect(problemsOf(closureSchema, { from: " ", reason: "Коледа" })).toEqual([
      ": Началната дата на неработния период е задължителна",
    ]);
    expect(
      problemsOf(siteSettingsSchema, {
        ...SITE_SETTINGS_FIXTURE,
        caisEopUrl: "ftp://example.bg",
      })
    ).toEqual(["caisEopUrl: Адресът трябва да започва с https:// или http://"]);
  });

  it("missing text, unknown choices and two email addresses", () => {
    const pathsOf = (schema: Parser, value: unknown) =>
      problemsOf(schema, value).map((problem) => problem.split(":")[0]);
    expect(pathsOf(eventFrontmatterSchema, { ...EVENT, title: "" })).toEqual([
      "title",
    ]);
    expect(
      pathsOf(documentFileSchema, { ...DOCUMENT, category: "x", file: "/a.pdf" })
    ).toEqual(["category"]);
    expect(
      pathsOf(weeklyMenuFileSchema, { ...MENU, days: [{ ...DAY, dayKey: "sun" }] })
    ).toEqual(["days.0.dayKey"]);
    expect(
      pathsOf(siteSettingsSchema, { ...SITE_SETTINGS_FIXTURE, email: "a@b.bg, c@d.bg" })
    ).toEqual(["email"]);
  });
});
