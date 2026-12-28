import { describe, expect, it, vi } from "vitest";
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
  getDocumentCategoryCounts,
  getEventBySlug,
  getGroupBySlug,
  getProjectBySlug,
  getSiteSettings,
  getStaticPageBySlug,
} from "@/lib/content";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import { parseWorkingHours } from "@/lib/seo";
import { DOCUMENT_CATEGORIES } from "@/lib/types";

const EXPECTED_STATIC_PAGE_SLUGS = [
  "koi-sme-nie",
  "istoriya",
  "misiya-i-viziya",
  "dneven-rezhim",
  "priem",
  "dokumenti-pri-postapvane",
  "roditelski-sreshti",
  "praznichen-kalendar",
  "profil-na-kupuvacha",
  "dostap-do-informatsiya",
  "deklaratsiya-za-dostapnost",
  "politika-za-lichni-danni",
  "obshti-usloviya",
] as const;

/** Checks of the seeded content: see the note in `migration-integrity.test.ts`. */
describe("Typed filesystem content loaders & Zod seed validation", () => {
  it("loads SiteSettings with Сграда 1 & Сграда 2 and standalone AnnouncementBanner", () => {
    const settings = getSiteSettings();
    expect(settings.shortName).toContain("Илинденче");
    expect(settings.building1.address).toContain("Пловдив");
    expect(settings.building2.address).toContain("Кукуш");
    // Staff may change the hours; the format is what search engines need.
    for (const { workingHours } of [settings, settings.building1, settings.building2]) {
      expect(parseWorkingHours(workingHours), workingHours).toBeDefined();
    }

    const announcement = getAnnouncementBanner();
    expect(typeof announcement.active).toBe("boolean");
    expect(typeof announcement.message).toBe("string");
  });

  // Staff publish a new menu every week, so this checks structure only;
  // menu content behaviour is covered with fixtures in the menu test files.
  it("loads every WeeklyMenu newest first, each resolvable for both units", () => {
    const menus = getAllWeeklyMenus();
    expect(menus.length).toBeGreaterThanOrEqual(1);
    const slugs = menus.map((m) => m.slug);
    expect([...slugs].sort().reverse()).toEqual(slugs);
    // The archived June 2026 PDF menus from the migration stay available.
    expect(slugs).toEqual(
      expect.arrayContaining(["2026-06-29", "2026-06-22", "2026-06-15", "2026-06-08"])
    );

    for (const menu of menus) {
      // Structured days, or a PDF-only (archived) menu.
      expect(
        menu.days.length > 0 || Boolean(menu.pdfKindergarten || menu.pdfNursery)
      ).toBe(true);
      expect(resolveMenuForUnit(menu, "kindergarten").days).toHaveLength(menu.days.length);
      expect(resolveMenuForUnit(menu, "nursery").days).toHaveLength(menu.days.length);
    }
  });

  it("loads all seeded EventPost MDX files matching canonical redirect slugs", () => {
    const events = getAllEvents();
    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(getEventBySlug("2026-11-02-den-na-narodnite-buditeli")).not.toBeNull();
    expect(getEventBySlug("2026-10-21-mesec-na-tikvata")).not.toBeNull();
    expect(getEventBySlug("2026-06-01-den-na-deteto")).not.toBeNull();

    // Sorted newest first
    expect(events[0].date >= events[1].date).toBe(true);
  });

  it("loads seeded Documents across all 8 canonical categories including archived toggle", () => {
    const allWithArchived = getAllDocuments({ includeArchived: true });
    const activeOnly = getAllDocuments({ includeArchived: false });
    expect(allWithArchived.length).toBeGreaterThan(activeOnly.length);

    // „Профил на купувача“ is a CMS page plus the ЦАИС ЕОП link (#40); it
    // needs no Document entry of its own.
    const counts = getDocumentCategoryCounts(true);
    for (const category of DOCUMENT_CATEGORIES) {
      if (category === "profil-na-kupuvacha") continue;
      expect(counts[category]).toBeGreaterThanOrEqual(1);
    }

    // Information-only entries (no file, no externalUrl) load and keep text.
    const councilDocs = getAllDocuments({ category: "obshtestven-savet" });
    const infoOnly = councilDocs.find((d) => !d.file && !d.externalUrl);
    expect(infoOnly?.description).toBeTruthy();

    const zdoiDocs = getAllDocuments({ category: "dostap-do-informatsiya" });
    expect(zdoiDocs.length).toBeGreaterThanOrEqual(1);
  });

  it("loads all 3 seeded Projects (silen-start, sofiya-sportuva, bdp)", () => {
    const projects = getAllProjects();
    expect(projects.length).toBeGreaterThanOrEqual(3);
    expect(getProjectBySlug("silen-start")?.status).toBe("active");
    expect(getProjectBySlug("sofiya-sportuva")?.status).toBe("active");
    expect(getProjectBySlug("bdp")?.status).toBe("archived");
  });

  it("loads the ClassroomGroups matching /ekip/grupa-* slugs", () => {
    const groups = getAllGroups();
    expect(groups.length).toBeGreaterThanOrEqual(1);
    expect(getGroupBySlug("grupa-mecho-puh")?.ageUnit).toBe("nursery");
    expect(getGroupBySlug("grupa-zdravec")?.ageUnit).toBe("kindergarten");
    expect(getAllGroups({ building: "building-1" }).length).toBeGreaterThan(0);
    expect(getAllGroups({ building: "building-2" }).length).toBeGreaterThan(0);
  });

  it("merged the duplicate album into its event (#38)", () => {
    // Its five photos were byte-identical to photos of this event.
    expect(getAlbumBySlug("decata-ot-chetvarta-grupa-zdravec")).toBeNull();
    expect(
      getAllAlbums().some((album) => album.slug === "decata-ot-chetvarta-grupa-zdravec")
    ).toBe(false);
    expect(
      getEventBySlug("2025-04-02-uchihme-igrahme-i-se-zabavlyavahme")?.gallery?.length
    ).toBeGreaterThanOrEqual(5);
  });

  it("loads every canonical StaticPage slug and verifies МИДТ accessibility declaration", () => {
    const allPages = getAllStaticPages();
    expect(allPages.length).toBeGreaterThanOrEqual(
      EXPECTED_STATIC_PAGE_SLUGS.length
    );

    for (const slug of EXPECTED_STATIC_PAGE_SLUGS) {
      const page = getStaticPageBySlug(slug);
      expect(page, `Missing static page: ${slug}`).not.toBeNull();
      expect(page?.body.length).toBeGreaterThan(20);
    }

    const accessibilityPage = getStaticPageBySlug("deklaratsiya-za-dostapnost");
    expect(accessibilityPage?.body).toContain("МИДТ");
    expect(accessibilityPage?.body).toContain("midt.gov.bg");
  });

  it("gives every loaded cover an alt text, written or automatic", () => {
    for (const event of getAllEvents()) {
      if (event.coverImage) expect(event.coverAlt.trim().length).toBeGreaterThan(0);
    }
    for (const project of getAllProjects()) {
      if (project.coverImage) expect(project.coverAlt.trim().length).toBeGreaterThan(0);
    }
  });

  // The site skips an entry it cannot use instead of failing; this lists any
  // published file that is being skipped so someone can fix it in the CMS.
  it("uses every published entry (none skipped as unusable)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      getSiteSettings();
      getAnnouncementBanner();
      getAllWeeklyMenus();
      getAllEvents();
      getAllDocuments({ includeArchived: true });
      getAllProjects();
      getAllGroups();
      getAllAlbums();
      getAllStaticPages();
      const skipped = warn.mock.calls
        .map((call) => String(call[0]))
        .filter((message) => message.startsWith("[content]"));
      expect(skipped).toEqual([]);
    } finally {
      warn.mockRestore();
    }
  });
});
