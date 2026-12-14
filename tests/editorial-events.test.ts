import { describe, expect, it } from "vitest";
import {
  formatEventPlaceAndTime,
  formatEventTime,
  getAdjacentEvents,
  HOME_EVENTS_LIMIT,
  getEventPhotoSet,
  parseYearParam,
  selectEventsForLiveSplit,
  splitEventsByDate,
} from "@/components/editorial/event-schedule";
import { toEventSummary } from "@/components/editorial/event-summary";
import { buildGalleryEntries } from "@/components/editorial/gallery-entries";
import {
  getAllAlbums,
  getAllEvents,
  getAllProjects,
  getEventsForProject,
  toProjectSlugs,
} from "@/lib/content";
import { getLegacyRedirects } from "@/lib/redirects";
import {
  eventFrontmatterSchema,
  type EventPost,
  type GalleryAlbum,
  type Project,
} from "@/lib/types";

function eventFixture(
  slug: string,
  date: string,
  extra: Partial<EventPost> = {}
): EventPost {
  return {
    slug,
    date,
    title: `Събитие ${slug}`,
    summary: "Кратко описание.",
    coverAlt: "Снимка",
    gallery: [],
    projectSlugs: [],
    isParentMeeting: false,
    body: "",
    ...extra,
  };
}

const photo = (src: string) => ({ src, alt: "Снимка" });

const ev = (slug: string, date: string) => ({ slug, date });

describe("splitEventsByDate", () => {
  const events = [
    ev("a", "2026-12-01"),
    ev("b", "2026-12-14"),
    ev("c", "2027-01-20"),
    ev("d", "2026-12-20"),
    ev("e", "2025-05-01"),
  ];

  it("treats today as upcoming and orders upcoming soonest first", () => {
    const { upcoming, past } = splitEventsByDate(events, "2026-12-14");
    expect(upcoming.map((e) => e.slug)).toEqual(["b", "d", "c"]);
    expect(past.map((e) => e.slug)).toEqual(["a", "e"]);
  });

  it("moves an event to past the day after it", () => {
    const { upcoming, past } = splitEventsByDate(events, "2026-12-15");
    expect(upcoming.map((e) => e.slug)).toEqual(["d", "c"]);
    expect(past.map((e) => e.slug)).toEqual(["b", "a", "e"]);
  });

  it("does not mutate its input", () => {
    const copy = [...events];
    splitEventsByDate(events, "2026-12-14");
    expect(events).toEqual(copy);
  });
});

describe("selectEventsForLiveSplit", () => {
  it("keeps everything from the build day on plus the newest earlier events", () => {
    const events = [
      ev("old1", "2024-01-01"),
      ev("old2", "2025-01-01"),
      ev("old3", "2026-01-01"),
      ev("soon", "2026-12-20"),
      ev("later", "2027-02-01"),
    ];
    const picked = selectEventsForLiveSplit(events, "2026-12-14", 2);
    expect(picked.map((e) => e.slug).sort()).toEqual(
      ["later", "old2", "old3", "soon"].sort()
    );
    // A later visit (after "soon" passed) still has the 3 newest past events.
    const { past } = splitEventsByDate(picked, "2026-12-21");
    expect(past.slice(0, 3).map((e) => e.slug)).toEqual(["soon", "old3", "old2"]);
  });
});

describe("getAdjacentEvents", () => {
  const events = [ev("mid", "2025-06-01"), ev("new", "2026-01-01"), ev("old", "2024-01-01")];

  it("finds the newer and older neighbour by date", () => {
    expect(getAdjacentEvents(events, "mid")).toEqual({
      newer: ev("new", "2026-01-01"),
      older: ev("old", "2024-01-01"),
    });
    expect(getAdjacentEvents(events, "new").newer).toBeNull();
    expect(getAdjacentEvents(events, "old").older).toBeNull();
    expect(getAdjacentEvents(events, "missing")).toEqual({ newer: null, older: null });
  });

  it("links every real event to at least one neighbour", () => {
    const all = getAllEvents();
    for (const event of all) {
      const { newer, older } = getAdjacentEvents(all, event.slug);
      expect(newer ?? older, event.slug).not.toBeNull();
    }
  });
});

describe("getEventPhotoSet", () => {
  it("skips the gallery photo that is the cover", () => {
    const gallery = [{ src: "/1.jpg" }, { src: "/2.jpg" }];
    expect(getEventPhotoSet(gallery, "/1.jpg")).toEqual([{ src: "/2.jpg" }]);
    expect(getEventPhotoSet(gallery, "/other.jpg")).toEqual(gallery);
    expect(getEventPhotoSet(gallery, undefined)).toEqual(gallery);
  });

  it("never repeats the cover in a real event's photo set", () => {
    for (const event of getAllEvents()) {
      const photos = getEventPhotoSet(event.gallery, event.coverImage);
      expect(photos.some((p) => p.src === event.coverImage), event.slug).toBe(false);
    }
  });
});

describe("parseYearParam", () => {
  const years = ["2026", "2025"];
  it("accepts only known years", () => {
    expect(parseYearParam("?year=2025", years)).toBe("2025");
    expect(parseYearParam("year=2026&x=1", years)).toBe("2026");
    expect(parseYearParam("?year=1999", years)).toBeNull();
    expect(parseYearParam("?year=abc", years)).toBeNull();
    expect(parseYearParam("", years)).toBeNull();
  });
});

describe("event time and Сграда", () => {
  it("formats the optional time and building", () => {
    expect(formatEventTime("17:00")).toBe("17:00 ч.");
    expect(formatEventTime("17:00 ч.")).toBe("17:00 ч.");
    expect(formatEventTime("  ")).toBeNull();
    expect(formatEventPlaceAndTime({ time: "17:00", buildingLabel: "Сграда 2" })).toBe(
      "17:00 ч., Сграда 2"
    );
    expect(formatEventPlaceAndTime({ buildingLabel: "Сграда 1" })).toBe("Сграда 1");
    expect(formatEventPlaceAndTime({})).toBeNull();
  });

  it("parses the short form of an upcoming event (no cover, time, building, parent meeting)", () => {
    const parsed = eventFrontmatterSchema.parse({
      title: "Родителска среща",
      date: "2027-01-20T10:00:00.000Z",
      summary: "Среща с родителите.",
      time: "17:30",
      building: "building-2",
      isParentMeeting: true,
    });
    expect(parsed.coverImage).toBeUndefined();
    expect(parsed.date).toBe("2027-01-20");
    expect(parsed.building).toBe("building-2");
    expect(parsed.isParentMeeting).toBe(true);
  });

  it("treats blank optional fields from Tina as unset", () => {
    const parsed = eventFrontmatterSchema.parse({
      title: "Събитие",
      date: "2026-01-01",
      summary: "Текст.",
      building: "",
      isParentMeeting: null,
      projects: [null, { project: "" }],
    });
    expect(parsed.building).toBeUndefined();
    expect(parsed.isParentMeeting).toBe(false);
  });

  it("shows the building label on the list row", () => {
    const event = eventFixture("2026-06-01-den-na-deteto", "2026-06-01");
    const summary = toEventSummary({ ...event, building: "building-1" });
    expect(summary.buildingLabel).toBe("Сграда 1");
    expect(summary).not.toHaveProperty("body");
  });
});

describe("project ↔ events", () => {
  it("resolves Tina project references to slugs", () => {
    expect(
      toProjectSlugs([
        { project: "content/projects/bdp.mdx" },
        { project: "content\\projects\\silen-start.mdx" },
        { project: "content/projects/bdp.mdx" },
        { project: "" },
        null,
        { project: "content/projects/../bad slug.mdx" },
      ])
    ).toEqual(["bdp", "silen-start"]);
    expect(toProjectSlugs(undefined)).toEqual([]);
  });

  it("links published events only to existing Проекти (structure only)", () => {
    const projectSlugs = new Set(getAllProjects().map((p) => p.slug));
    for (const project of projectSlugs) {
      for (const event of getEventsForProject(project)) {
        expect(event.projectSlugs).toContain(project);
      }
    }
    for (const event of getAllEvents()) {
      for (const slug of event.projectSlugs) {
        expect(projectSlugs.has(slug), `${event.slug} → ${slug}`).toBe(true);
      }
    }
  });
});

describe("home events band selection", () => {
  it("hands the band the 3 newest past events plus everything ahead", () => {
    expect(HOME_EVENTS_LIMIT).toBe(3);
    const events = [
      "2026-12-20",
      "2026-12-10",
      "2026-11-30",
      "2026-11-20",
      "2026-11-10",
    ].map((date) => ({ slug: date, date }));
    expect(
      selectEventsForLiveSplit(events, "2026-12-14", HOME_EVENTS_LIMIT).map(
        (e) => e.slug
      )
    ).toEqual(["2026-12-20", "2026-12-10", "2026-11-30", "2026-11-20"]);
  });
});

describe("Галерия (#38)", () => {
  const projectFixture = (slug: string, gallery: string[], extra: Partial<Project> = {}): Project => ({
    slug,
    title: `Проект ${slug}`,
    status: "active",
    summary: "Описание.",
    coverAlt: "Снимка",
    gallery: gallery.map(photo),
    body: "",
    ...extra,
  });
  const albumFixture = (slug: string, date: string): GalleryAlbum => ({
    slug,
    date,
    title: `Албум ${slug}`,
    coverAlt: "Снимка",
    photos: [photo(`/a/${slug}.jpg`)],
  });

  it("lists events, albums and projects with photos, linking to the photos", () => {
    const entries = buildGalleryEntries(
      [
        eventFixture("b-event", "2025-04-02", { gallery: [photo("/e/1.jpg")] }),
        eventFixture("a-event", "2025-04-02", { gallery: [photo("/e/2.jpg")] }),
        eventFixture("no-photos", "2026-01-01"),
        // Only the cover: nothing left to show under it.
        eventFixture("cover-only", "2026-02-01", {
          coverImage: "/e/c.jpg",
          gallery: [photo("/e/c.jpg")],
        }),
      ],
      [albumFixture("album", "2025-05-01")],
      [
        projectFixture("z-project", ["/p/1.jpg", "/p/2.jpg"], {
          coverImage: "/p/1.jpg",
          period: "2024 – 2029",
        }),
        projectFixture("a-project", ["/p/3.jpg"]),
        projectFixture("empty-project", []),
      ]
    );
    expect(entries.map((e) => `${e.kind}:${e.slug}`)).toEqual([
      "album:album",
      // Same day: by slug.
      "event:a-event",
      "event:b-event",
      // Undated Проекти follow, by slug.
      "project:a-project",
      "project:z-project",
    ]);
    expect(entries.find((e) => e.slug === "a-event")?.href).toBe(
      "/sabitiya/a-event#snimki"
    );
    expect(entries.find((e) => e.slug === "album")?.href).toBe("/galeriya/album");
    expect(entries.find((e) => e.slug === "z-project")).toMatchObject({
      href: "/proekti/z-project#snimki",
      period: "2024 – 2029",
      photoCount: 1,
      coverSrc: "/p/1.jpg",
    });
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

  it("301s the merged album straight to its event's photos", () => {
    const bySource = new Map(getLegacyRedirects().map((r) => [r.source, r]));
    const target =
      "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme#snimki";
    for (const source of [
      "/galeriya/decata-ot-chetvarta-grupa-zdravec",
      "/galeriya/decata-ot-chetvarta-grupa-zdravec/",
      "/gallery/decata-ot-chetvarta-grupa-zdravec.html",
    ]) {
      expect(bySource.get(source), source).toMatchObject({
        destination: target,
        statusCode: 301,
      });
    }
  });
});
