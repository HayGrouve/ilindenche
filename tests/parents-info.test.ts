import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAnnouncementDismissKey,
  getPreHydrationHideScript,
  isAnnouncementCurrent,
} from "@/components/layout/announcement-helpers";
import {
  PARENTS_DROPDOWN,
  withEDiaryLink,
} from "@/components/layout/nav-data";
import {
  formatClosureRange,
  getNextClosure,
  getUpcomingClosures,
  isClosureOngoing,
} from "@/components/pages/closures";
import { isMedicalStaffRole } from "@/components/pages/medical-staff";
import { splitPhoneNumbers } from "@/components/pages/phone-text";
import {
  getAnnouncementBanner,
  getSiteSettings,
  getStaticPageBySlug,
} from "@/lib/content";
import { getSofiaDateIso, toSofiaCalendarDate } from "@/lib/sofia-date";
import {
  ANNOUNCEMENT_KINDS,
  announcementConfigSchema,
  closureSchema,
  siteSettingsSchema,
  specialistSchema,
  type Closure,
} from "@/lib/types";

describe("getSofiaDateIso", () => {
  it("gives the Sofia calendar day of an instant", () => {
    expect(getSofiaDateIso(new Date("2026-12-23T21:59:00.000Z"))).toBe(
      "2026-12-23"
    );
    expect(getSofiaDateIso(new Date("2026-12-23T22:00:00.000Z"))).toBe(
      "2026-12-24"
    );
    // Summer time (UTC+3)
    expect(getSofiaDateIso(new Date("2026-07-14T21:00:00.000Z"))).toBe(
      "2026-07-15"
    );
  });
});

describe("toSofiaCalendarDate", () => {
  it("keeps a plain ISO date as written", () => {
    expect(toSofiaCalendarDate("2026-12-24")).toBe("2026-12-24");
  });

  it("reads a CMS date-picker instant as the Sofia calendar day", () => {
    // Midnight 24 December in Sofia (UTC+2) is stored as 22:00Z the day before.
    expect(toSofiaCalendarDate("2026-12-23T22:00:00.000Z")).toBe("2026-12-24");
    // Summer time (UTC+3)
    expect(toSofiaCalendarDate("2026-07-14T21:00:00.000Z")).toBe("2026-07-15");
    expect(toSofiaCalendarDate("2026-12-24T10:00:00.000Z")).toBe("2026-12-24");
  });

  it("returns undefined for empty or invalid values", () => {
    expect(toSofiaCalendarDate(undefined)).toBeUndefined();
    expect(toSofiaCalendarDate(null)).toBeUndefined();
    expect(toSofiaCalendarDate("  ")).toBeUndefined();
    expect(toSofiaCalendarDate("not a date")).toBeUndefined();
  });
});

describe("closureSchema", () => {
  it("treats an empty end date as a single day and defaults to both buildings", () => {
    const closure = closureSchema.parse({
      from: "2026-12-23T22:00:00.000Z",
      reason: "Бъдни вечер",
    });
    expect(closure).toMatchObject({
      from: "2026-12-24",
      to: "2026-12-24",
      building: "both",
    });
  });

  it("never lets the end date fall before the start date", () => {
    const closure = closureSchema.parse({
      from: "2027-01-05",
      to: "2027-01-02",
      reason: "Грешка при въвеждане",
      building: "building-2",
      dutyKindergarten: "  ",
    });
    expect(closure.to).toBe("2027-01-05");
    expect(closure.building).toBe("building-2");
    expect(closure.dutyKindergarten).toBeUndefined();
  });

  it("reads a building cleared in the CMS (\"\" or null) as both buildings", () => {
    for (const building of ["", null, undefined]) {
      expect(
        closureSchema.parse({ from: "2026-12-24", reason: "Х", building })
          .building
      ).toBe("both");
    }
    expect(
      closureSchema.safeParse({ from: "2026-12-24", reason: "Х", building: "x" })
        .success
    ).toBe(false);
  });

  it("rejects a closure without a start date or reason", () => {
    expect(closureSchema.safeParse({ from: "", reason: "Х" }).success).toBe(
      false
    );
    expect(
      closureSchema.safeParse({ from: "2026-12-24", reason: "" }).success
    ).toBe(false);
  });
});

describe("specialistSchema", () => {
  it("reads a building cleared in the CMS as no building", () => {
    for (const building of ["", null, undefined]) {
      expect(
        specialistSchema.parse({ name: "А", role: "Логопед", building }).building
      ).toBeUndefined();
    }
    expect(
      specialistSchema.parse({ name: "А", role: "Логопед", building: "building-1" })
        .building
    ).toBe("building-1");
  });

  it("recognises the medical contact by role", () => {
    expect(isMedicalStaffRole("Медицинска сестра")).toBe(true);
    expect(isMedicalStaffRole("Старша медицинска сестра")).toBe(true);
    expect(isMedicalStaffRole("Мед. сестра")).toBe(true);
    expect(isMedicalStaffRole("мед.сестра")).toBe(true);
    expect(isMedicalStaffRole("Логопед")).toBe(false);
  });
});

describe("closure selection", () => {
  const closures: Closure[] = [
    { from: "2027-03-03", to: "2027-03-03", reason: "Национален празник", building: "both" },
    { from: "2026-12-24", to: "2027-01-02", reason: "Коледни празници", building: "both" },
    { from: "2026-11-01", to: "2026-11-01", reason: "Ден на будителите", building: "both" },
  ];

  it("drops periods that have ended and sorts the rest by start date", () => {
    expect(
      getUpcomingClosures(closures, "2026-12-14").map((c) => c.reason)
    ).toEqual(["Коледни празници", "Национален празник"]);
  });

  it("counts a period under way today as the next closure", () => {
    expect(getNextClosure(closures, "2026-12-30")?.reason).toBe(
      "Коледни празници"
    );
    expect(getNextClosure(closures, "2027-01-02")?.reason).toBe(
      "Коледни празници"
    );
    expect(getNextClosure(closures, "2027-01-03")?.reason).toBe(
      "Национален празник"
    );
  });

  it("knows when a period is under way", () => {
    const christmas = closures[1];
    expect(isClosureOngoing(christmas, "2026-12-23")).toBe(false);
    expect(isClosureOngoing(christmas, "2026-12-24")).toBe(true);
    expect(isClosureOngoing(christmas, "2027-01-02")).toBe(true);
    expect(isClosureOngoing(christmas, "2027-01-03")).toBe(false);
  });

  it("returns null when nothing is ahead", () => {
    expect(getNextClosure(closures, "2027-03-04")).toBeNull();
    expect(getNextClosure([], "2026-12-14")).toBeNull();
  });

  it("formats ranges with and without the year", () => {
    const christmas = closures[1];
    expect(formatClosureRange(christmas)).toBe("24.12 – 02.01");
    expect(formatClosureRange(christmas, { withYear: true })).toBe(
      "24.12.2026 – 02.01.2027 г."
    );
    expect(formatClosureRange(closures[0])).toBe("03.03");
    expect(formatClosureRange(closures[0], { withYear: true })).toBe(
      "03.03.2027 г."
    );
  });
});

describe("announcement banner", () => {
  it("reads Tina's blank kind option as urgent", () => {
    for (const kind of ["", null, undefined]) {
      const parsed = announcementConfigSchema.parse({
        active: true,
        kind,
        message: "Градината е затворена.",
      });
      expect(parsed.kind).toBe("urgent");
    }
    expect(() =>
      announcementConfigSchema.parse({ active: true, kind: "other", message: "" })
    ).toThrow();
  });

  it("defaults older notices without a kind to urgent", () => {
    const parsed = announcementConfigSchema.parse({
      active: true,
      message: "Градината е затворена.",
    });
    expect(parsed.kind).toBe("urgent");
    expect(parsed.showUntil).toBeUndefined();
  });

  it("normalises the end date to the Sofia calendar day", () => {
    const parsed = announcementConfigSchema.parse({
      active: true,
      kind: "info",
      message: "Ден на отворените врати",
      showUntil: "2027-04-28T21:00:00.000Z",
    });
    expect(parsed.showUntil).toBe("2027-04-29");
  });

  it("shows the notice up to and including its last day", () => {
    expect(isAnnouncementCurrent(undefined, "2030-01-01")).toBe(true);
    expect(isAnnouncementCurrent("2027-04-29", "2027-04-29")).toBe(true);
    expect(isAnnouncementCurrent("2027-04-29", "2027-04-30")).toBe(false);
  });

  it("keys a dismissal to the message and link, so a new notice shows again", () => {
    const base = { message: "Ден на отворените врати", linkHref: "/za-roditelite/priem" };
    const key = getAnnouncementDismissKey(base);
    expect(key).toMatch(/^ilindenche:announcement-dismissed:[0-9a-f]{8}$/);
    expect(getAnnouncementDismissKey({ ...base })).toBe(key);
    expect(
      getAnnouncementDismissKey({ ...base, message: "Грипна ваканция" })
    ).not.toBe(key);
    expect(getAnnouncementDismissKey({ ...base, linkHref: "/kontakti" })).not.toBe(
      key
    );
  });

  describe("pre-hydration hide script", () => {
    const KEY = "ilindenche:announcement-dismissed:abcd1234";

    /** Runs the inline script against a fake banner, storage and clock. */
    function run(
      showUntil: string | undefined,
      { dismissed = false, now = "2026-12-14T10:00:00.000Z", storageThrows = false } = {}
    ): boolean {
      const banner = { hidden: false };
      const document = { currentScript: { previousElementSibling: banner } };
      const window = {
        sessionStorage: {
          getItem: (key: string) => {
            if (storageThrows) throw new Error("blocked");
            return dismissed && key === KEY ? "1" : null;
          },
        },
      };
      vi.setSystemTime(new Date(now));
      try {
        new Function("document", "window", getPreHydrationHideScript(KEY, showUntil))(
          document,
          window
        );
      } finally {
        vi.useRealTimers();
      }
      return banner.hidden;
    }

    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("keeps a current banner visible", () => {
      expect(run(undefined)).toBe(false);
      expect(run("2026-12-14")).toBe(false);
    });

    it("hides a banner closed in this tab", () => {
      expect(run(undefined, { dismissed: true })).toBe(true);
    });

    it("hides a banner whose last day (Sofia time) has passed", () => {
      expect(run("2026-12-13")).toBe(true);
      // 23:30Z on the 13th is already the 14th in Sofia.
      expect(run("2026-12-13", { now: "2026-12-13T23:30:00.000Z" })).toBe(true);
      expect(run("2026-12-13", { now: "2026-12-13T21:30:00.000Z" })).toBe(false);
    });

    it("leaves the banner visible when storage is blocked", () => {
      expect(run(undefined, { storageThrows: true })).toBe(false);
    });

    it("still hides an expired banner when storage is blocked", () => {
      expect(run("2026-12-13", { storageThrows: true })).toBe(true);
    });
  });

  it("parses the published banner settings (structure only)", () => {
    const banner = getAnnouncementBanner();
    expect(ANNOUNCEMENT_KINDS).toContain(banner.kind);
    expect(typeof banner.active).toBe("boolean");
  });
});

describe("site settings for parents", () => {
  const settings = getSiteSettings();
  /** The published settings as raw input, without the optional addresses. */
  const settingsFixture = {
    ...settings,
    freePlacesUrl: undefined,
    admissionsRegulationUrl: undefined,
    eDiaryUrl: undefined,
  };

  it("drops an optional address without https:// instead of failing the build", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const parsed = siteSettingsSchema.parse({
        ...settingsFixture,
        freePlacesUrl: "kg.sofia.bg/dg-52",
        admissionsRegulationUrl: "www.sofia.bg/naredba",
        eDiaryUrl: "https://kids.onebook.bg/",
      });
      expect(parsed.freePlacesUrl).toBeUndefined();
      expect(parsed.admissionsRegulationUrl).toBeUndefined();
      expect(parsed.eDiaryUrl).toBe("https://kids.onebook.bg/");
      expect(warn).toHaveBeenCalledTimes(2);
      expect(String(warn.mock.calls[0][0])).toContain("freePlacesUrl");
    } finally {
      warn.mockRestore();
    }
    const blank = siteSettingsSchema.parse({ ...settingsFixture, eDiaryUrl: "  " });
    expect(blank.eDiaryUrl).toBeUndefined();
  });

  it("parses the optional parent links and lists (structure only)", () => {
    for (const url of [
      settings.eDiaryUrl,
      settings.admissionsRegulationUrl,
      settings.freePlacesUrl,
    ]) {
      if (url !== undefined) expect(url).toMatch(/^https?:\/\//);
    }
    expect(Array.isArray(settings.specialists)).toBe(true);
    expect(Array.isArray(settings.closures)).toBe(true);
  });

  it("adds the e-diary as an external link only when the address is set", () => {
    const eDiaryUrl = "https://kids.onebook.bg/";
    const withDiary = withEDiaryLink(PARENTS_DROPDOWN.items, eDiaryUrl);
    expect(withDiary.at(-1)).toMatchObject({
      label: "Електронен дневник",
      href: eDiaryUrl,
      external: true,
      description: "Външен сайт: kids.onebook.bg",
    });
    expect(withEDiaryLink(PARENTS_DROPDOWN.items, undefined)).toBe(
      PARENTS_DROPDOWN.items
    );
    expect(withEDiaryLink(PARENTS_DROPDOWN.items, "not a url")).toBe(
      PARENTS_DROPDOWN.items
    );
  });

  it("publishes the absences and extra-activities pages (structure only)", () => {
    for (const slug of [
      "otsastviya",
      "dopalnitelni-deynosti",
      "dokumenti-pri-postapvane",
    ]) {
      const page = getStaticPageBySlug(slug);
      expect(page, slug).not.toBeNull();
      expect(page!.title.length).toBeGreaterThan(0);
      expect(page!.body.trim().length).toBeGreaterThan(0);
    }
  });

});

describe("splitPhoneNumbers", () => {
  it("finds the appointment number inside visiting hours", () => {
    const parts = splitPhoneNumbers(
      "Сряда: 15:30 – 17:00 ч. (с предварителна уговорка на 0884 801 576)"
    );
    expect(parts.filter((p) => p.kind === "phone")).toEqual([
      { kind: "phone", value: "0884 801 576" },
    ]);
    expect(parts.map((p) => p.value).join("")).toBe(
      "Сряда: 15:30 – 17:00 ч. (с предварителна уговорка на 0884 801 576)"
    );
  });

  it("matches international numbers and ignores times and years", () => {
    expect(
      splitPhoneNumbers("+359 2 426 37 77 или +359 884 801 576")
        .filter((p) => p.kind === "phone")
        .map((p) => p.value)
    ).toEqual(["+359 2 426 37 77", "+359 884 801 576"]);
    expect(
      splitPhoneNumbers("07:00 – 19:00 ч., учебна 2026/2027 г.").every(
        (p) => p.kind === "text"
      )
    ).toBe(true);
  });
});
