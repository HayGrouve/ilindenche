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
  getAnnouncementBanner,
  getDocumentBySlug,
  getDocumentCategoryCounts,
  getEventBySlug,
  getGroupBySlug,
  getLatestWeeklyMenu,
  getProjectBySlug,
  getSiteSettings,
  getStaticPageBySlug,
  getWeeklyMenuBySlug,
  isSafeSlug,
  resolveImageAlt,
  resolveMediaCdnUrl,
  rewriteMediaUrlsInMarkdown,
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
  it("loads SiteSettings with Сграда 1 & Сграда 2 and standalone AnnouncementBanner", () => {
    const settings = getSiteSettings();
    expect(settings.shortName).toContain("Илинденче");
    expect(settings.building1.address).toContain("Пловдив");
    expect(settings.building2.address).toContain("Кукуш");
    expect(settings.workingHours).toContain("07:00");
    expect(settings.workingHours).toContain("19:00");

    const announcement = getAnnouncementBanner();
    expect(typeof announcement.active).toBe("boolean");
    expect(announcement.message.length).toBeGreaterThan(0);
  });

  it("loads the seeded 2026-12-07 WeeklyMenu plus all 4 June 2026 archived PDF menus", () => {
    const menus = getAllWeeklyMenus();
    expect(menus.length).toBeGreaterThanOrEqual(5);
    expect(menus.map((m) => m.slug)).toEqual([
      "2026-12-07",
      "2026-06-29",
      "2026-06-22",
      "2026-06-15",
      "2026-06-08",
    ]);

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

  it("loads all 11 ClassroomGroups matching /ekip/grupa-* slugs", () => {
    const groups = getAllGroups();
    expect(groups).toHaveLength(11);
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
      getEventBySlug("2025-04-02-uchihme-igrahme-i-se-zabavlyavahme")?.gallery
    ).toHaveLength(6);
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

    const event = getEventBySlug("2026-06-01-den-na-deteto");
    expect(event?.coverAlt).toContain("1 юни");
    const project = getProjectBySlug("silen-start");
    expect(project?.coverAlt).toContain("Силен старт");
  });

  it("rejects path traversal and unsafe slugs across all get*BySlug loaders", () => {
    expect(isSafeSlug("grupa-mecho-puh")).toBe(true);
    expect(isSafeSlug("2026-12-07")).toBe(true);
    expect(isSafeSlug("../settings/site")).toBe(false);
    expect(isSafeSlug("../../package")).toBe(false);
    expect(isSafeSlug("foo/bar")).toBe(false);
    expect(isSafeSlug("foo\\bar")).toBe(false);
    expect(isSafeSlug("%2e%2e%2fsettings")).toBe(false);
    expect(isSafeSlug("")).toBe(false);
    expect(isSafeSlug("-leading-dash")).toBe(false);

    expect(getGroupBySlug("../settings/site")).toBeNull();
    expect(getEventBySlug("../../package")).toBeNull();
    expect(getWeeklyMenuBySlug("../settings/site")).toBeNull();
    expect(getDocumentBySlug("../settings/site")).toBeNull();
    expect(getProjectBySlug("../pages/priem")).toBeNull();
    expect(getAlbumBySlug("../settings/site")).toBeNull();
    expect(getStaticPageBySlug("../events/2026-06-01-den-na-deteto")).toBeNull();
  });

  it("rewrites canonical media.ilindenche.net URLs when NEXT_PUBLIC_S3_CDN_URL points to staging r2.dev", () => {
    const prev = process.env.NEXT_PUBLIC_S3_CDN_URL;
    try {
      process.env.NEXT_PUBLIC_S3_CDN_URL = "https://pub-test123.r2.dev/";
      expect(
        resolveMediaCdnUrl("https://media.ilindenche.net/documents/test.pdf")
      ).toBe("https://pub-test123.r2.dev/documents/test.pdf");
      expect(
        resolveMediaCdnUrl("https://kg.sofia.bg/")
      ).toBe("https://kg.sofia.bg/");
      expect(
        rewriteMediaUrlsInMarkdown(
          "Изтеглете [PDF](https://media.ilindenche.net/menus/a.pdf)"
        )
      ).toBe("Изтеглете [PDF](https://pub-test123.r2.dev/menus/a.pdf)");
    } finally {
      if (prev === undefined) {
        delete process.env.NEXT_PUBLIC_S3_CDN_URL;
      } else {
        process.env.NEXT_PUBLIC_S3_CDN_URL = prev;
      }
    }
  });
});
