import { afterEach, describe, expect, it } from "vitest";
import { slugifyDatedBg } from "@/lib/slugify-bg";
import { toSofiaCalendarDate } from "@/lib/sofia-date";
import { siteSettingsSchema, weeklyMenuFileSchema } from "@/lib/types";
import {
  cleanSettingsEmails,
  validateEmail,
} from "../tina/fields/email-validation";
import { normalizeWeekDates } from "../tina/fields/menu-defaults";

describe("dates picked by hand in the CMS", () => {
  // The picker stores midnight in Sofia as an instant on the previous UTC day.
  const menu = { weekLabel: "29.03 – 02.04.2027" };

  it("keeps the day when a winter date is changed to a summer one", () => {
    const parsed = weeklyMenuFileSchema.parse({
      ...menu,
      weekStart: "2027-03-28T21:00:00.000Z",
      weekEnd: "2027-04-01T21:00:00.000Z",
    });
    expect(parsed.weekStart).toBe("2027-03-29");
    expect(parsed.weekEnd).toBe("2027-04-02");
  });

  it("still reads plain dates and YAML dates as written", () => {
    const parsed = weeklyMenuFileSchema.parse({
      ...menu,
      weekStart: "2026-12-14",
      weekEnd: new Date("2026-12-18T00:00:00.000Z"),
    });
    expect(parsed.weekStart).toBe("2026-12-14");
    expect(parsed.weekEnd).toBe("2026-12-18");
    expect(() =>
      weeklyMenuFileSchema.parse({ ...menu, weekStart: "утре", weekEnd: "" })
    ).toThrow(/YYYY-MM-DD/);
  });

  describe("without a time zone", () => {
    const zone = process.env.TZ;
    afterEach(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });
    it("keeps the written day wherever the site is built", () => {
      for (const tz of ["UTC", "Europe/Sofia", "America/New_York"]) {
        process.env.TZ = tz;
        expect(toSofiaCalendarDate("2026-06-01T23:30:00")).toBe("2026-06-01");
        expect(toSofiaCalendarDate("2026-06-01T00:00")).toBe("2026-06-01");
      }
    });
  });

  it("uses the same day in the file name", () => {
    expect(slugifyDatedBg("2027-03-28T21:00:00.000Z", "Пролет")).toBe(
      "2027-03-29-prolet"
    );
  });

  it("saves the week as plain dates and completes what is missing", () => {
    expect(
      normalizeWeekDates({
        weekStart: "2027-03-28T21:00:00.000Z",
        weekEnd: "2027-04-01T21:00:00.000Z",
        weekLabel: "Моя седмица",
      })
    ).toEqual({
      weekStart: "2027-03-29",
      weekEnd: "2027-04-02",
      weekLabel: "Моя седмица",
    });
    expect(normalizeWeekDates({ weekStart: "2027-03-28T21:00:00.000Z" })).toEqual({
      weekStart: "2027-03-29",
      weekEnd: "2027-04-02",
      weekLabel: "29.03 – 02.04.2027",
    });
    expect(normalizeWeekDates({ weekLabel: "без дати" })).toEqual({
      weekLabel: "без дати",
    });
  });
});

describe("emails in Настройки на сайта", () => {
  const building = (id: "building-1" | "building-2") => ({
    id,
    label: "Сграда",
    address: "ул. „Примерна“ № 1",
    district: "Район",
    phone: "+359 2 000 00 00",
    email: "office@example.bg",
    workingHours: "07:00 – 19:00 ч.",
    mapsUrl: "https://example.bg/",
  });
  const settings = {
    kindergartenName: "ДГ",
    shortName: "ДГ",
    eik: "000000000",
    municipality: "София",
    workingHours: "07:00 – 19:00 ч.",
    email: "office@example.bg",
    admissionsPortalUrl: "https://example.bg/",
    caisEopUrl: "https://example.bg/",
    building1: building("building-1"),
    building2: building("building-2"),
    director: { name: "Име", visitingHours: "Вторник" },
    dpo: { name: "ДЛЗД", email: "dpo@example.bg" },
  };

  it("ignores spaces and invisible characters around an address", () => {
    const parsed = siteSettingsSchema.parse({
      ...settings,
      email: " office@example.bg\n",
      building1: { ...settings.building1, email: " office@example.bg" },
      dpo: { name: "ДЛЗД", email: "​dpo@example.bg " },
    });
    expect(parsed.email).toBe("office@example.bg");
    expect(parsed.building1.email).toBe("office@example.bg");
    expect(parsed.dpo.email).toBe("dpo@example.bg");
    expect(
      siteSettingsSchema.safeParse({ ...settings, email: "office" }).success
    ).toBe(false);
  });

  it("tells the editor what is wrong before saving", () => {
    expect(validateEmail("dpo@example.bg ")).toBeUndefined();
    expect(validateEmail("")).toMatch(/Попълнете/);
    expect(validateEmail(undefined)).toMatch(/Попълнете/);
    expect(validateEmail("dpo@example")).toMatch(/Проверете адреса/);
    for (const two of [
      "a@example.bg, b@example.bg",
      "a@example.bg; b@example.bg",
      "a@example.bg b@example.bg",
    ]) {
      expect(validateEmail(two)).toMatch(/само един адрес/);
    }
  });

  it("cleans the addresses on save and refuses a wrong one", () => {
    const cleaned = cleanSettingsEmails({
      ...settings,
      email: " office@example.bg ",
      dpo: { name: "ДЛЗД", email: "dpo@example.bg " },
    });
    expect(cleaned.email).toBe("office@example.bg");
    expect(cleaned.dpo).toEqual({ name: "ДЛЗД", email: "dpo@example.bg" });

    expect(() =>
      cleanSettingsEmails({ ...settings, dpo: { name: "ДЛЗД", email: "dpo@" } })
    ).toThrow(/Длъжностно лице/);
    expect(() => cleanSettingsEmails({ ...settings, email: "" })).toThrow(
      /Официална електронна поща/
    );
  });
});
