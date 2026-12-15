import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import {
  getAllAlbums,
  getAllDocuments,
  getAllEvents,
  getAllGroups,
  getAllProjects,
  getDocumentCategoryCounts,
} from "@/lib/content";
import {
  DEFAULT_SITE_URL,
  TIER_1_PAGE_REDIRECT_MAP,
} from "@/lib/redirects";
import { DOCUMENT_CATEGORIES } from "@/lib/types";

/**
 * Checks of the migrated content itself. Staff change that content through the
 * CMS, so a failure here can be a normal edit: run `pnpm test:content` by hand,
 * never as a condition for publishing. Code tests belong in `tests/`.
 */
describe("Wave 3A Migration & Redirect-Destination Parity", () => {
  const events = getAllEvents();
  const projects = getAllProjects();
  const groups = getAllGroups();
  const albums = getAllAlbums();
  const allDocuments = getAllDocuments({ includeArchived: true });

  it("matches every /sabitiya/<slug> destination in TIER_1_PAGE_REDIRECT_MAP with a real migrated EventPost (all 13)", () => {
    const eventDestinations = [
      ...new Set(
        TIER_1_PAGE_REDIRECT_MAP.map(([, dest]) => dest.split("#")[0]).filter(
          (dest) => dest.startsWith("/sabitiya/")
        )
      ),
    ];

    expect(eventDestinations).toHaveLength(13);
    // Staff keep adding Събития; the 13 migrated ones must all still exist.
    expect(events.length).toBeGreaterThanOrEqual(13);

    const eventSlugs = new Set(events.map((e) => e.slug));
    for (const dest of eventDestinations) {
      const slug = dest.replace(/^\/sabitiya\//, "");
      expect(
        eventSlugs.has(slug),
        `Redirect destination ${dest} has no matching content/events/${slug}.mdx`
      ).toBe(true);
    }
  });

  it("matches every /proekti/<slug> destination in TIER_1_PAGE_REDIRECT_MAP with a real migrated Project (all 3)", () => {
    const projectDestinations = [
      ...new Set(
        TIER_1_PAGE_REDIRECT_MAP.map(([, dest]) => dest).filter((dest) =>
          dest.startsWith("/proekti/")
        )
      ),
    ];

    expect(projectDestinations).toHaveLength(3);
    expect(projects.length).toBeGreaterThanOrEqual(3);

    const projectSlugs = new Set(projects.map((p) => p.slug));
    for (const dest of projectDestinations) {
      const slug = dest.replace(/^\/proekti\//, "");
      expect(
        projectSlugs.has(slug),
        `Redirect destination ${dest} has no matching content/projects/${slug}.mdx`
      ).toBe(true);
    }
  });

  it("links events only to existing Проекти", () => {
    const projectSlugs = new Set(projects.map((p) => p.slug));
    for (const event of events) {
      for (const slug of event.projectSlugs) {
        expect(projectSlugs.has(slug), `${event.slug} → ${slug}`).toBe(true);
      }
    }
  });

  it("matches every /ekip/<slug> destination in TIER_1_PAGE_REDIRECT_MAP with a real migrated ClassroomGroup (all 11)", () => {
    const groupDestinations = [
      ...new Set(
        TIER_1_PAGE_REDIRECT_MAP.map(([, dest]) => dest).filter((dest) =>
          dest.startsWith("/ekip/")
        )
      ),
    ];

    expect(groupDestinations).toHaveLength(11);
    expect(groups.length).toBeGreaterThanOrEqual(1);

    const groupSlugs = new Set(groups.map((g) => g.slug));
    for (const dest of groupDestinations) {
      const slug = dest.replace(/^\/ekip\//, "");
      expect(
        groupSlugs.has(slug),
        `Redirect destination ${dest} has no matching content/groups/${slug}.json`
      ).toBe(true);
    }

    // Confirm real scraped staff names are populated on all 11 groups
    for (const group of groups) {
      expect(
        group.teachers.length,
        `Group ${group.slug} should have scraped staff entries`
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("matches every /galeriya/<slug> destination in TIER_1_PAGE_REDIRECT_MAP with a real GalleryAlbum", () => {
    const albumDestinations = [
      ...new Set(
        TIER_1_PAGE_REDIRECT_MAP.map(([, dest]) => dest).filter((dest) =>
          dest.startsWith("/galeriya/")
        )
      ),
    ];

    const albumSlugs = new Set(albums.map((a) => a.slug));

    for (const dest of albumDestinations) {
      const slug = dest.replace(/^\/galeriya\//, "");
      expect(
        albumSlugs.has(slug),
        `Redirect destination ${dest} has no matching content/albums/${slug}.json`
      ).toBe(true);
    }
  });

  it("has >= 25 migrated Documents across all 8 DocumentCategory buckets (including active & archived)", () => {
    expect(allDocuments.length).toBeGreaterThanOrEqual(25);

    const counts = getDocumentCategoryCounts(true);
    for (const category of DOCUMENT_CATEGORIES) {
      // „Профил на купувача“ is a CMS page + ЦАИС ЕОП link, no entries (#40).
      if (category === "profil-na-kupuvacha") continue;
      expect(
        counts[category],
        `DocumentCategory "${category}" must have at least 1 document`
      ).toBeGreaterThanOrEqual(1);
    }

    // Active vs archived split ensures 2025-2026 documents lead cleanly
    const activeDocs = getAllDocuments({ includeArchived: false });
    expect(activeDocs.length).toBeGreaterThan(0);
    expect(allDocuments.length).toBeGreaterThan(activeDocs.length);
  });

  it("generates a dynamic sitemap() covering all 13 events, 3 projects, 11 groups, 8 document categories, albums, and core static pages", () => {
    const entries = sitemap();
    const urls = new Set(entries.map((entry) => entry.url));

    // No duplicate URLs
    expect(urls.size).toBe(entries.length);

    // Core static pages (homepage emitted without trailing slash to match canonical)
    expect(urls.has(DEFAULT_SITE_URL)).toBe(true);
    expect(urls.has(`${DEFAULT_SITE_URL}/`)).toBe(false);

    for (const corePath of [
      "",
      "/sedmichno-menyu",
      "/sabitiya",
      "/dokumenti",
      "/kontakti",
      "/ekip",
      "/proekti",
      "/galeriya",
      "/za-nas/koi-sme-nie",
      "/za-nas/istoriya",
      "/za-nas/misiya-i-viziya",
      "/za-roditelite/priem",
      "/za-roditelite/dokumenti-pri-postapvane",
      "/za-roditelite/dneven-rezhim",
      "/za-roditelite/roditelski-sreshti",
      "/za-roditelite/praznichen-kalendar",
      "/dostap-do-informatsiya",
      "/deklaratsiya-za-dostapnost",
      "/politika-za-lichni-danni",
      "/obshti-usloviya",
      "/karta-na-sayta",
    ]) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}${corePath}`),
        `Sitemap missing core route ${corePath}`
      ).toBe(true);
    }

    // All 8 DocumentCategory routes
    for (const category of DOCUMENT_CATEGORIES) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}/dokumenti/${category}`),
        `Sitemap missing document category /dokumenti/${category}`
      ).toBe(true);
    }

    // All 13 Events
    for (const event of events) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}/sabitiya/${event.slug}`),
        `Sitemap missing event /sabitiya/${event.slug}`
      ).toBe(true);
    }

    // All 3 Projects
    for (const project of projects) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}/proekti/${project.slug}`),
        `Sitemap missing project /proekti/${project.slug}`
      ).toBe(true);
    }

    // All 11 ClassroomGroups
    for (const group of groups) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}/ekip/${group.slug}`),
        `Sitemap missing group /ekip/${group.slug}`
      ).toBe(true);
    }

    // All GalleryAlbums
    for (const album of albums) {
      expect(
        urls.has(`${DEFAULT_SITE_URL}/galeriya/${album.slug}`),
        `Sitemap missing album /galeriya/${album.slug}`
      ).toBe(true);
    }
  });

  it("uses R2 CDN URLs for migrated event, project, and album photos", () => {
    const expectedOrigin = (
      process.env.NEXT_PUBLIC_S3_CDN_URL?.trim() || "https://media.ilindenche.net"
    ).replace(/\/+$/, "");

    // Migrated galleries should reference the active R2 media CDN (never legacy ilindenche.net/uploads or drive.google.com)
    const eventPhotosCount = events.reduce((sum, e) => sum + e.gallery.length, 0);
    const projectPhotosCount = projects.reduce((sum, p) => sum + p.gallery.length, 0);
    const albumPhotosCount = albums.reduce((sum, a) => sum + a.photos.length, 0);
    expect(eventPhotosCount).toBe(45);
    expect(projectPhotosCount).toBe(20);
    // The only legacy album duplicated an event and was merged into it (#38).
    expect(albumPhotosCount).toBe(0);

    for (const event of events) {
      if (event.coverImage) {
        expect(event.coverImage.startsWith(`${expectedOrigin}/events/`)).toBe(true);
      }
      for (const img of event.gallery) {
        expect(img.src.startsWith(`${expectedOrigin}/events/`)).toBe(true);
      }
    }
    for (const project of projects) {
      if (project.coverImage) {
        expect(project.coverImage.startsWith(`${expectedOrigin}/projects/`)).toBe(true);
      }
      for (const img of project.gallery) {
        expect(img.src.startsWith(`${expectedOrigin}/projects/`)).toBe(true);
      }
    }
    for (const album of albums) {
      if (album.coverImage) {
        expect(album.coverImage.startsWith(`${expectedOrigin}/albums/`)).toBe(true);
      }
      for (const img of album.photos) {
        expect(img.src.startsWith(`${expectedOrigin}/albums/`)).toBe(true);
      }
    }
  });
});
