import { describe, expect, it } from "vitest";
import {
  formatEventPlaceAndTime,
  formatEventTime,
  getAdjacentEvents,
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
  getEventBySlug,
  getEventsForProject,
} from "@/lib/content";
import { getLegacyRedirects } from "@/lib/redirects";
import { eventFrontmatterSchema } from "@/lib/types";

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
    const event = getEventBySlug("2026-06-01-den-na-deteto");
    expect(event).not.toBeNull();
    const summary = toEventSummary({ ...event!, building: "building-1" });
    expect(summary.buildingLabel).toBe("Сграда 1");
    expect(summary).not.toHaveProperty("body");
  });
});

describe("project ↔ events", () => {
  it("resolves Tina project references to slugs", () => {
    const event = getEventBySlug("2025-04-03-s-grizha-za-po-malkite");
    expect(event?.projectSlugs).toEqual(["bdp"]);
  });

  it("lists the road-safety events on the БДП project", () => {
    expect(getEventsForProject("bdp").map((e) => e.slug)).toEqual([
      "2025-04-03-s-grizha-za-po-malkite",
      "2025-04-02-gosti-ot-chetvarta-grupa",
      "2025-04-02-uchihme-igrahme-i-se-zabavlyavahme",
    ]);
    expect(getEventsForProject("silen-start")).toEqual([]);
  });
});

describe("Галерия (#38)", () => {
  const entries = buildGalleryEntries(getAllEvents(), getAllAlbums());

  it("lists every event that has its own photos, linking to the photos", () => {
    const withPhotos = getAllEvents().filter(
      (e) => getEventPhotoSet(e.gallery, e.coverImage).length > 0
    );
    const eventEntries = entries.filter((e) => e.kind === "event");
    expect(eventEntries.map((e) => e.slug).sort()).toEqual(
      withPhotos.map((e) => e.slug).sort()
    );
    for (const entry of eventEntries) {
      expect(entry.href).toBe(`/sabitiya/${entry.slug}#snimki`);
      expect(entry.photoCount).toBeGreaterThan(0);
    }
  });

  it("is newest first and shows no photo set twice", () => {
    const dates = entries.map((e) => e.date);
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
    const titles = entries.map((e) => `${e.date}|${e.title}`);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("301s the merged album straight to its event", () => {
    const bySource = new Map(getLegacyRedirects().map((r) => [r.source, r]));
    const target = "/sabitiya/2025-04-02-uchihme-igrahme-i-se-zabavlyavahme";
    expect(bySource.get("/galeriya/decata-ot-chetvarta-grupa-zdravec")).toMatchObject({
      destination: target,
      statusCode: 301,
    });
    expect(
      bySource.get("/gallery/decata-ot-chetvarta-grupa-zdravec.html")?.destination
    ).toBe(target);
  });
});
