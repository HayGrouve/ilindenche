/**
 * TinaCMS saves `null` for an optional field she empties (a PDF, photo or
 * date removed with its trash icon). Such a save must never hide the entry.
 *
 * For every collection in the real tina/config.ts this takes a made-up
 * document with every field filled, sets each optional field (one that is not
 * required and that she can see) to `null`, and checks that the site still
 * loads it without a warning. A new optional field is covered automatically.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("tinacms", () => ({
  defineConfig: (config: unknown) => config,
  wrapFieldsWithMeta: (component: unknown) => component,
  Button: () => null,
  GroupListField: () => null,
  useCMS: () => null,
}));
vi.mock("next-tinacms-s3", () => ({ TinaCloudS3MediaStore: class {} }));

import config from "../tina/config";
import { HiddenField } from "../tina/fields/HiddenField";
import {
  getAlbumBySlug,
  getAnnouncementBanner,
  getDocumentBySlug,
  getEventBySlug,
  getGroupBySlug,
  getProjectBySlug,
  getSiteSettings,
  getStaticPageBySlug,
  getWeeklyMenuBySlug,
} from "@/lib/content";

interface FieldLike {
  name: string;
  type: string;
  list?: boolean;
  required?: boolean;
  fields?: FieldLike[];
  ui?: { component?: unknown };
}

interface CollectionLike {
  name: string;
  path: string;
  format?: string;
  fields: FieldLike[];
}

type Doc = Record<string, unknown>;

const PHOTO = "https://media.example.bg/primer/snimka.webp";
const PDF = "https://media.example.bg/primer/menu.pdf";

const meal = () => ({ text: "Ястие", allergens: ["gluten"] });
const override = () => ({ text: "Друго ястие", allergens: ["dairy"], clearAllergens: false });
const gallery = () => [{ src: PHOTO, caption: "Надпис" }];

/** One made-up document per collection with every field filled. */
const FULL_DOCUMENTS: Record<string, { file: string; slug: string; doc: Doc }> = {
  menu: {
    file: "2026-12-14.json",
    slug: "2026-12-14",
    doc: {
      wordPasteHelper: "таблица",
      weekLabel: "14.12 – 18.12.2026",
      weekStart: "2026-12-14T10:00:00.000Z",
      weekEnd: "2026-12-18T10:00:00.000Z",
      breadNoteKindergarten: "Хляб",
      breadNoteNursery: "Хляб",
      days: [
        {
          dayKey: "mon",
          dayLabel: "Понеделник",
          shortLabel: "Пн",
          date: "14.12",
          closedNote: "Неучебен ден",
          breakfast: { ...meal(), snack10: "Плод" },
          lunchFirst: meal(),
          lunchSecond: meal(),
          lunchThird: meal(),
          afternoonSnack: meal(),
          nurseryOverride: {
            breakfast: { ...override(), snack10: "Плод", clearSnack10: false },
            lunchFirst: override(),
            lunchSecond: override(),
            lunchThird: override(),
            afternoonSnack: override(),
          },
        },
      ],
      pdfKindergarten: PDF,
      pdfNursery: PDF,
    },
  },
  event: {
    file: "2026-05-01-primerno-sabitie.mdx",
    slug: "2026-05-01-primerno-sabitie",
    doc: {
      title: "Примерно събитие",
      date: "2026-05-01T09:00:00.000Z",
      time: "17:00",
      building: "building-1",
      isParentMeeting: true,
      summary: "Кратко резюме.",
      coverImage: PHOTO,
      gallery: gallery(),
      projects: [{ project: "content/projects/primeren-proekt.mdx" }],
    },
  },
  officialDocument: {
    file: "primeren-dokument.json",
    slug: "primeren-dokument",
    doc: {
      title: "Примерен документ",
      category: "administrativni",
      publishedDate: "2026-09-15T10:00:00.000Z",
      schoolYear: "2026/2027",
      description: "Информационен запис.",
      file: PDF,
      externalUrl: "https://example.bg/dokument",
      archived: false,
    },
  },
  announcement: {
    file: "banner.json",
    slug: "banner",
    doc: {
      active: true,
      kind: "info",
      message: "Съобщение.",
      linkHref: "https://example.bg/",
      linkLabel: "Още",
      showUntil: "2026-12-31T10:00:00.000Z",
    },
  },
  album: {
    file: "primeren-album.json",
    slug: "primeren-album",
    doc: {
      title: "Примерен албум",
      date: "2026-03-20T10:00:00.000Z",
      description: "Описание.",
      coverImage: PHOTO,
      photos: gallery(),
    },
  },
  group: {
    file: "grupa-primer.json",
    slug: "grupa-primer",
    doc: {
      name: "Група „Пример“",
      ageUnit: "kindergarten",
      ageGroupLabel: "3–4 години",
      building: "building-1",
      teachers: [{ name: "Име Фамилия", role: "Учител" }],
      motto: "Девиз",
      description: "Описание.",
      photo: PHOTO,
      order: 1,
    },
  },
  project: {
    file: "primeren-proekt.mdx",
    slug: "primeren-proekt",
    doc: {
      title: "Примерен проект",
      status: "active",
      period: "2026",
      fundingSource: "Примерна програма",
      summary: "Кратко описание.",
      coverImage: PHOTO,
      gallery: gallery(),
    },
  },
  page: {
    file: "primerna-stranitsa.mdx",
    slug: "primerna-stranitsa",
    doc: {
      title: "Примерна страница",
      subtitle: "Подзаглавие",
      updatedAt: "2026-09-01T10:00:00.000Z",
      gallery: gallery(),
    },
  },
  siteSettings: {
    file: "site.json",
    slug: "site",
    doc: (() => {
      const building = (id: string) => ({
        id,
        label: "Сграда",
        address: "ул. „Примерна“ № 1",
        district: "Примерен район",
        phone: "+359 2 000 00 01",
        email: "example@example.bg",
        workingHours: "07:00 – 19:00 ч.",
        visitingHours: "Сряда",
        mapsUrl: "https://www.google.com/maps",
        notes: "Бележка",
      });
      return {
        kindergartenName: "Примерна детска градина",
        shortName: "ДГ Пример",
        eik: "000000000",
        municipality: "Примерна община",
        workingHours: "07:00 – 19:00 ч.",
        email: "example@example.bg",
        admissionsPortalUrl: "https://example.bg/",
        caisEopUrl: "https://example.bg/",
        building1: building("building-1"),
        building2: building("building-2"),
        director: { name: "Име Фамилия", title: "Директор", visitingHours: "Сряда", phone: "+359 2 000 00 03" },
        dpo: { name: "Име Фамилия", email: "example@example.bg", phone: "+359 2 000 00 04" },
        freePlacesUrl: "https://example.bg/",
        admissionsRegulationUrl: "https://example.bg/",
        eDiaryUrl: "https://example.bg/",
        specialists: [
          { name: "Име Фамилия", role: "Логопед", building: "both", consultationHours: "Вторник", phone: "+359 2 000 00 05" },
        ],
        closures: [
          { from: "2026-12-24T10:00:00.000Z", to: "2027-01-02T10:00:00.000Z", reason: "Празници", building: "both", dutyKindergarten: "ДГ № 1" },
        ],
      };
    })(),
  },
};

const LOADERS: Record<string, (slug: string) => unknown> = {
  menu: getWeeklyMenuBySlug,
  event: getEventBySlug,
  officialDocument: getDocumentBySlug,
  announcement: () => getAnnouncementBanner(),
  album: getAlbumBySlug,
  group: getGroupBySlug,
  project: getProjectBySlug,
  page: getStaticPageBySlug,
  siteSettings: () => getSiteSettings(),
};

/**
 * Fields she must fill in even though Tina does not mark them: a document needs
 * a file, an address or a description (the save check asks for one of them).
 */
const KEEP: Record<string, string[]> = { officialDocument: ["description"] };

/**
 * A field she can leave empty: not required, not hidden, not the body, and not
 * a group with required fields of its own (e.g. „Сграда 1“ in the settings).
 */
function canEmpty(field: FieldLike, keep: string[]): boolean {
  const hasRequiredInside =
    field.type === "object" &&
    !field.list &&
    (field.fields ?? []).some((inner) => inner.required === true);
  return (
    field.required !== true &&
    field.ui?.component !== HiddenField &&
    field.type !== "rich-text" &&
    !hasRequiredInside &&
    !keep.includes(field.name)
  );
}

/** Every optional field set to null; a group or list itself becomes null. */
function nullWholeFields(fields: FieldLike[], doc: Doc, keep: string[]): Doc {
  const out: Doc = { ...doc };
  for (const field of fields) {
    if (!(field.name in doc)) continue;
    if (canEmpty(field, keep)) out[field.name] = null;
    else if (field.type === "object" && !field.list && field.fields)
      out[field.name] = nullWholeFields(field.fields, doc[field.name] as Doc, keep);
  }
  return out;
}

/** Groups and lists kept, every optional field inside them set to null. */
function nullInnerFields(fields: FieldLike[], doc: Doc, keep: string[]): Doc {
  const out: Doc = { ...doc };
  for (const field of fields) {
    if (!(field.name in doc)) continue;
    const value = doc[field.name];
    if (field.type === "object" && field.fields) {
      out[field.name] = field.list
        ? (value as Doc[]).map((item) => nullInnerFields(field.fields!, item, keep))
        : nullInnerFields(field.fields, value as Doc, keep);
    } else if (canEmpty(field, keep)) {
      out[field.name] = null;
    }
  }
  return out;
}

const collections = (config as unknown as { schema: { collections: CollectionLike[] } })
  .schema.collections;

describe("an optional field saved as null keeps the entry on the site", () => {
  let root: string;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "ilindenche-nulls-"));
    vi.spyOn(process, "cwd").mockReturnValue(root);
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  function write(collection: CollectionLike, file: string, doc: Doc) {
    const dir = path.join(root, collection.path);
    fs.mkdirSync(dir, { recursive: true });
    const text =
      collection.format === "mdx"
        ? matter.stringify("Текст.\n", doc)
        : JSON.stringify(doc, null, 2);
    fs.writeFileSync(path.join(dir, file), text);
  }

  it("has a made-up document for every collection", () => {
    expect(Object.keys(FULL_DOCUMENTS).sort()).toEqual(
      collections.map((collection) => collection.name).sort()
    );
  });

  describe.each(collections.map((collection) => [collection.name, collection] as const))(
    "%s",
    (name, collection) => {
      const sample = FULL_DOCUMENTS[name];
      const keep = KEEP[name] ?? [];

      it.each([
        ["with every field filled", (doc: Doc) => doc],
        ["with every optional field null", (doc: Doc) => nullWholeFields(collection.fields, doc, keep)],
        ["with every optional field inside groups and lists null", (doc: Doc) => nullInnerFields(collection.fields, doc, keep)],
      ])("loads %s", (_label, change) => {
        write(collection, sample.file, change(sample.doc));
        expect(LOADERS[name](sample.slug)).not.toBeNull();
        expect(warn).not.toHaveBeenCalled();
      });
    }
  );

  it("keeps a menu whose PDF was removed with the trash icon", () => {
    const menu = collections.find((collection) => collection.name === "menu")!;
    write(menu, "2026-12-14.json", { ...FULL_DOCUMENTS.menu.doc, pdfKindergarten: null });
    const loaded = getWeeklyMenuBySlug("2026-12-14");
    expect(loaded?.pdfKindergarten).toBeUndefined();
    expect(loaded?.pdfNursery).toBe(PDF);
  });
});
