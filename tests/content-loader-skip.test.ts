import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAlbumBySlug,
  getAllAlbums,
  getAllDocuments,
  getAllEvents,
  getAllGroups,
  getAllProjects,
  getAllStaticPages,
  getAllWeeklyMenus,
  getAnnouncementBanner,
  getDocumentBySlug,
  getEventBySlug,
  getGroupBySlug,
  getProjectBySlug,
  getSiteSettings,
  getStaticPageBySlug,
  getWeeklyMenuBySlug,
} from "@/lib/content";
import { siteSettingsSchema } from "@/lib/types";
import { SITE_SETTINGS_FIXTURE } from "./fixtures/site-settings";

/**
 * Made-up content with one entry per collection that was saved half-filled
 * in the CMS (no title, no name, broken JSON). Each must be skipped with a
 * warning while the good entries next to it still load.
 */
const FIXTURE_ROOT = path.join(__dirname, "fixtures", "broken-content");

describe("content loaders skip entries the site cannot use", () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.spyOn(process, "cwd").mockReturnValue(FIXTURE_ROOT);
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function warnedAbout(text: string): boolean {
    return warn.mock.calls.some((call: unknown[]) => String(call[0]).includes(text));
  }

  it("skips an album without a title and an empty photo slot", () => {
    const albums = getAllAlbums();
    expect(albums.map((album) => album.slug)).toEqual(["proletno-tarzhestvo"]);
    expect(albums[0].photos).toHaveLength(1);
    expect(warnedAbout('album "album.json"')).toBe(true);
    expect(warnedAbout('photo #2 in album "proletno-tarzhestvo.json"')).toBe(true);
    expect(getAlbumBySlug("album")).toBeNull();
  });

  it("skips a group without a name and a team member without a role", () => {
    const groups = getAllGroups();
    expect(groups.map((group) => group.slug)).toEqual(["grupa-primer"]);
    expect(groups[0].teachers).toEqual([{ name: "Име Фамилия", role: "Учител" }]);
    expect(warnedAbout('group "grupa-.json"')).toBe(true);
    expect(warnedAbout('team member #2 in group "grupa-primer.json"')).toBe(true);
    expect(getGroupBySlug("grupa-primer")?.name).toBe("Група „Пример“");
  });

  it("skips an event, document, project and page saved without their title", () => {
    expect(getAllEvents().map((event) => event.slug)).toEqual([
      "2026-05-01-primerno-sabitie",
    ]);
    expect(getEventBySlug("2026-12-21-sabitie")).toBeNull();

    expect(getAllDocuments().map((doc) => doc.slug)).toEqual([
      "primeren-dokument",
    ]);
    expect(getDocumentBySlug("dokument")).toBeNull();

    expect(getAllProjects().map((project) => project.slug)).toEqual([
      "primeren-proekt",
    ]);
    expect(getProjectBySlug("proekt")).toBeNull();

    expect(getAllStaticPages().map((page) => page.slug)).toEqual([
      "primerna-stranitsa",
    ]);
    expect(getStaticPageBySlug("bez-zaglavie")).toBeNull();

    expect(warnedAbout('event "2026-12-21-sabitie.mdx"')).toBe(true);
    expect(warnedAbout('document "dokument.json"')).toBe(true);
  });

  it("skips a menu without its period and Friday", () => {
    expect(getAllWeeklyMenus().map((menu) => menu.slug)).toEqual([
      "2026-12-14",
    ]);
    expect(getWeeklyMenuBySlug("2026-12-21")).toBeNull();
    expect(warnedAbout('menu "2026-12-21.json"')).toBe(true);
  });

  it("keeps entries whose PDF, photo or date was emptied in the CMS (saved as null)", () => {
    // The good fixtures carry Tina's `"pdfKindergarten": null`, `coverImage: null`, …
    // tests/content-loader-nulls.test.ts checks every optional field of every collection.
    const menu = getWeeklyMenuBySlug("2026-12-14");
    expect(menu?.pdfKindergarten).toBeUndefined();
    expect(menu?.breadNoteKindergarten).toBe("");
    expect(getAlbumBySlug("proletno-tarzhestvo")?.coverImage).toBeUndefined();
    expect(getGroupBySlug("grupa-primer")?.photo).toBeUndefined();
    expect(getDocumentBySlug("primeren-dokument")?.file).toBeUndefined();
    expect(getEventBySlug("2026-05-01-primerno-sabitie")?.coverImage).toBeUndefined();
    expect(getProjectBySlug("primeren-proekt")?.period).toBeUndefined();
    expect(getStaticPageBySlug("primerna-stranitsa")?.updatedAt).toBeUndefined();
    expect(warnedAbout("primeren")).toBe(false);
    expect(warnedAbout("2026-12-14")).toBe(false);
  });

  it("hides an announcement whose file cannot be read", () => {
    const banner = getAnnouncementBanner();
    expect(banner.active).toBe(false);
    expect(warnedAbout("announcement")).toBe(true);
  });
});

describe("site settings lists", () => {
  it("drop a closure or specialist left half-filled instead of failing the settings", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const settings = siteSettingsSchema.parse({
        ...SITE_SETTINGS_FIXTURE,
        closures: [
          { from: "2026-12-24", to: "2027-01-02", reason: "Коледни празници" },
          { reason: "Без дата" },
          {},
        ],
        specialists: [{ name: "Име Фамилия", role: "Логопед" }, { name: "" }],
      });
      expect(settings.closures.map((closure) => closure.reason)).toEqual([
        "Коледни празници",
      ]);
      expect(settings.specialists.map((person) => person.role)).toEqual([
        "Логопед",
      ]);
      expect(warn).toHaveBeenCalledTimes(3);
    } finally {
      warn.mockRestore();
    }
  });
});

describe("site settings file", () => {
  it("names the file when it cannot be read", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ilindenche-settings-"));
    try {
      fs.mkdirSync(path.join(root, "content", "settings"), { recursive: true });
      vi.spyOn(process, "cwd").mockReturnValue(root);
      const file = path.join(root, "content", "settings", "site.json");

      fs.writeFileSync(file, '{ "kindergartenName": ');
      expect(() => getSiteSettings()).toThrow(
        /content\/settings\/site\.json: .*JSON/
      );

      fs.writeFileSync(file, JSON.stringify({ ...SITE_SETTINGS_FIXTURE, email: "" }));
      expect(() => getSiteSettings()).toThrow(/content\/settings\/site\.json: email/);
    } finally {
      vi.restoreAllMocks();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
