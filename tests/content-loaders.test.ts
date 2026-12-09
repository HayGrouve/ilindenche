import { describe, expect, it } from "vitest";
import {
  getAlbumBySlug,
  getAllAlbums,
  getAllDocuments,
  getAllEvents,
  getAllGroups,
  getAllProjects,
  getAllStaticPages,
  getAllWeeklyMenus,
  getDocumentCategoryCounts,
  getEventBySlug,
  getGroupBySlug,
  getLatestWeeklyMenu,
  getProjectBySlug,
  getSiteSettings,
  getStaticPageBySlug,
  resolveImageAlt,
} from "@/lib/content";
import { resolveMenuForUnit } from "@/lib/menu-parser";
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

describe("Typed filesystem content loaders & Zod seed validation", () => {
  it("loads SiteSettings with Сграда 1, Сграда 2, and AnnouncementBanner config", () => {
    const settings = getSiteSettings();
    expect(settings.shortName).toContain("Илинденче");
    expect(settings.building1.address).toContain("Пловдив");
    expect(settings.building2.address).toContain("Кукуш");
    expect(settings.workingHours).toContain("07:00");
    expect(settings.workingHours).toContain("19:00");
    expect(typeof settings.announcement.active).toBe("boolean");
  });

  it("loads the seeded 2026-12-07 WeeklyMenu and resolves Thursday Ясла override", () => {
    const menus = getAllWeeklyMenus();
    expect(menus.length).toBeGreaterThanOrEqual(1);

    const latest = getLatestWeeklyMenu();
    expect(latest).not.toBeNull();
    expect(latest?.slug).toBe("2026-12-07");
    expect(latest?.days).toHaveLength(5);

    if (!latest) return;
    const nursery = resolveMenuForUnit(latest, "nursery");
    expect(nursery.days[3].breakfast.text).toContain("шарена сол");
    expect(nursery.days[3].breakfast.allergens).not.toContain("honey");
    expect(nursery.days[3].breakfast.isNurseryDiff).toBe(true);
    expect(nursery.breadNote).toContain("Добруджа");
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

    const counts = getDocumentCategoryCounts(true);
    for (const category of DOCUMENT_CATEGORIES) {
      expect(counts[category]).toBeGreaterThanOrEqual(1);
    }

    const buyerDocs = getAllDocuments({ category: "profil-na-kupuvacha" });
    expect(buyerDocs.some((d) => d.externalUrl?.includes("eop.bg"))).toBe(true);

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

  it("loads all 11 ClassroomGroups matching /ekip/grupa-* slugs", () => {
    const groups = getAllGroups();
    expect(groups).toHaveLength(11);
    expect(getGroupBySlug("grupa-mecho-puh")?.ageUnit).toBe("nursery");
    expect(getGroupBySlug("grupa-zdravec")?.ageUnit).toBe("kindergarten");
    expect(getAllGroups({ building: "building-1" }).length).toBeGreaterThan(0);
    expect(getAllGroups({ building: "building-2" }).length).toBeGreaterThan(0);
  });

  it("loads the seeded GalleryAlbum", () => {
    const albums = getAllAlbums();
    expect(albums.length).toBeGreaterThanOrEqual(1);
    expect(
      getAlbumBySlug("decata-ot-chetvarta-grupa-zdravec")
    ).not.toBeNull();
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

  it("provides automatic WCAG 1.1.1 Bulgarian alt fallback", () => {
    expect(resolveImageAlt("Деца рисуват", "Есен")).toBe("Деца рисуват");
    expect(resolveImageAlt(undefined, "Ден на детето")).toContain(
      "Ден на детето"
    );
  });
});
