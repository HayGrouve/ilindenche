import { describe, expect, it } from "vitest";
import {
  documentMatchesQuery,
  parseSearchQuery,
} from "@/components/documents/document-search";
import {
  getAdjacentEvents,
  getEventPhotoSet,
} from "@/components/editorial/event-schedule";
import { buildGalleryEntries } from "@/components/editorial/gallery-entries";
import {
  getAllAlbums,
  getAllDocuments,
  getAllEvents,
  getAllProjects,
  getAllStaticPages,
  getAnnouncementBanner,
  getEventsForProject,
  getRecentWeeklyMenus,
  getSiteSettings,
  getStaticPageBySlug,
} from "@/lib/content";
import { contentTitle, SITE_NAME } from "@/lib/seo";
import { ANNOUNCEMENT_KINDS } from "@/lib/types";

/** The code applied to whatever is published: see `migration-integrity.test.ts`. */
describe("published Събития, Проекти and Галерия", () => {
  it("never produces a doubled name for any Събитие", () => {
    for (const event of getAllEvents()) {
      const value = contentTitle(event.title);
      const full =
        typeof value === "string" ? `${value} – ${SITE_NAME}` : JSON.stringify(value);
      expect(full.split("Илинденче").length - 1).toBeLessThanOrEqual(1);
    }
  });

  it("names the kindergarten once for every Събитие cover", () => {
    for (const event of getAllEvents()) {
      expect(event.coverAlt.split("Илинденче").length - 1).toBeLessThanOrEqual(1);
    }
  });

  it("links every real event to at least one neighbour", () => {
    const all = getAllEvents();
    for (const event of all) {
      const { newer, older } = getAdjacentEvents(all, event.slug);
      expect(newer ?? older, event.slug).not.toBeNull();
    }
  });

  it("never repeats the cover in a real event's photo set", () => {
    for (const event of getAllEvents()) {
      const photos = getEventPhotoSet(event.gallery, event.coverImage);
      expect(photos.some((p) => p.src === event.coverImage), event.slug).toBe(false);
    }
  });

  it("finds the published events of every Проект (structure only)", () => {
    for (const { slug: project } of getAllProjects()) {
      for (const event of getEventsForProject(project)) {
        expect(event.projectSlugs).toContain(project);
      }
    }
  });

  it("covers every published photo set once (structure only)", () => {
    const events = getAllEvents();
    const projects = getAllProjects();
    const entries = buildGalleryEntries(events, getAllAlbums(), projects);

    const eventsWithPhotos = events.filter(
      (e) => getEventPhotoSet(e.gallery, e.coverImage).length > 0
    );
    const projectsWithPhotos = projects.filter(
      (p) => getEventPhotoSet(p.gallery, p.coverImage).length > 0
    );
    const slugsOf = (kind: string) =>
      entries.filter((e) => e.kind === kind).map((e) => e.slug).sort();
    expect(slugsOf("event")).toEqual(eventsWithPhotos.map((e) => e.slug).sort());
    expect(slugsOf("project")).toEqual(
      projectsWithPhotos.map((p) => p.slug).sort()
    );
    for (const entry of entries) {
      expect(entry.photoCount).toBeGreaterThan(0);
    }

    const keys = entries.map((e) => `${e.kind}:${e.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    const dates = entries.flatMap((e) => (e.date ? [e.date] : []));
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
  });
});

describe("published settings and pages for parents", () => {
  it("parses the published banner settings (structure only)", () => {
    const banner = getAnnouncementBanner();
    expect(ANNOUNCEMENT_KINDS).toContain(banner.kind);
    expect(typeof banner.active).toBe("boolean");
  });

  it("parses the optional parent links and lists (structure only)", () => {
    const settings = getSiteSettings();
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

describe("Document search against the published library (structure only)", () => {
  const all = getAllDocuments({ includeArchived: true });

  it("finds every published Document by its own title", () => {
    for (const document of all) {
      expect(
        documentMatchesQuery(document, parseSearchQuery(document.title)),
        document.slug
      ).toBe(true);
    }
  });

  it("„ДОД“ finds every Document in that category", () => {
    const hits = all.filter((d) =>
      documentMatchesQuery(d, parseSearchQuery("ДОД"))
    );
    for (const document of all) {
      if (document.category === "dopalnitelni-obrazovatelni-deynosti") {
        expect(hits).toContain(document);
      }
    }
  });
});

describe("published weekly menus", () => {
  it("reads the published menus (structure only)", () => {
    const recent = getRecentWeeklyMenus("2026-12-14");
    for (const menu of recent) {
      expect(menu.weekStart <= menu.weekEnd).toBe(true);
    }
  });
});

describe("published Страници and Настройки", () => {
  it("hold no notes meant for the editors", () => {
    const published = JSON.stringify([getSiteSettings(), getAllStaticPages()]);
    expect(published).not.toMatch(
      /бележка за (администрацията|редактора)|подлежи на актуализация|преди официално публикуване|\[попълнете\]/i
    );
  });
});
