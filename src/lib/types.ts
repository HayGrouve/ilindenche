// Not plain "zod": the local editor bundles one copy for each import name, and
// TinaCMS already asks for "zod" in version 3.
import { z } from "zod/v4";
import { toSofiaCalendarDate } from "./sofia-date";

// ---------------------------------------------------------------------------
// Shared Domain Enums & Labels (aligned with GLOSSARY.md)
// ---------------------------------------------------------------------------

/**
 * The 14 allergens of Regulation (EU) 1169/2011, Annex II, plus honey, which
 * is not on the EU list but which the kitchen marks in its Word menu.
 */
export const ALLERGEN_KEYS = [
  "gluten",
  "dairy",
  "egg",
  "fish",
  "honey",
  "nuts",
  "peanuts",
  "soy",
  "sesame",
  "celery",
  "mustard",
  "crustaceans",
  "molluscs",
  "lupin",
  "sulphites",
] as const;

export type AllergenKey = (typeof ALLERGEN_KEYS)[number];

export const ALLERGEN_LABELS: Readonly<Record<AllergenKey, string>> = {
  gluten: "глутен",
  dairy: "млечни",
  egg: "яйце",
  fish: "риба",
  honey: "мед",
  nuts: "ядки",
  peanuts: "фъстъци",
  soy: "соя",
  sesame: "сусам",
  celery: "целина",
  mustard: "синап",
  crustaceans: "ракообразни",
  molluscs: "мекотели",
  lupin: "лупина",
  sulphites: "сулфити",
};

export const AGE_UNITS = ["kindergarten", "nursery"] as const;
export type AgeUnit = (typeof AGE_UNITS)[number];

export const AGE_UNIT_LABELS: Readonly<Record<AgeUnit, string>> = {
  kindergarten: "Детска градина",
  nursery: "Ясла",
};

export const BUILDINGS = ["building-1", "building-2"] as const;
export type BuildingId = (typeof BUILDINGS)[number];

export const BUILDING_LABELS: Readonly<Record<BuildingId, string>> = {
  "building-1": "Сграда 1",
  "building-2": "Сграда 2",
};

export const DOCUMENT_CATEGORIES = [
  "administrativni",
  "blanki",
  "byudzhet-i-otcheti",
  "obshtestven-savet",
  "dopalnitelni-obrazovatelni-deynosti",
  "dokumenti-pri-postapvane",
  "profil-na-kupuvacha",
  "dostap-do-informatsiya",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Readonly<
  Record<DocumentCategory, string>
> = {
  administrativni: "Административни",
  blanki: "Бланки",
  "byudzhet-i-otcheti": "Бюджет и отчети",
  "obshtestven-savet": "Обществен съвет",
  "dopalnitelni-obrazovatelni-deynosti": "Допълнителни образователни дейности",
  "dokumenti-pri-postapvane": "Документи при постъпване",
  "profil-na-kupuvacha": "Профил на купувача",
  "dostap-do-informatsiya": "Достъп до информация (ЗДОИ)",
};

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

export const PROJECT_STATUSES = ["active", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

// ---------------------------------------------------------------------------
// Helper schemas
// ---------------------------------------------------------------------------

/*
 * TinaCMS saves `null` for an optional field she empties, e.g. a PDF, photo or
 * date removed with its trash icon. Every optional field below accepts `null`
 * and treats it as missing, so emptying a field never hides the whole entry.
 */

/** Optional text: blank or `null` means missing. */
const optionalNonEmptyString = z
  .string()
  .nullish()
  .transform((value) => value?.trim() || undefined)
  .optional();

/** Text that may be left empty: missing or `null` means "". */
const textOrEmpty = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

/** Any optional value; `null` means missing. */
function optionalField<T extends z.ZodType>(schema: T) {
  return schema
    .nullish()
    .transform((value) => value ?? undefined)
    .optional();
}

/** An on/off switch; missing or `null` means off. */
const switchOff = z
  .boolean()
  .nullish()
  .transform((value) => value === true);

/** A list that may be missing or `null`, meaning empty. */
function listOrEmpty<T extends z.ZodType>(item: T) {
  return z
    .array(item)
    .nullish()
    .transform((items): z.output<T>[] => items ?? []);
}

/** A group of fields that may be missing or `null`, meaning all empty. */
function groupOrEmpty<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => value ?? {}, schema);
}

const safeHttpUrlSchema = z
  .url()
  .refine((value) => /^https?:\/\//i.test(value.trim()), {
    message: "Адресът трябва да започва с https:// или http://",
  });

const optionalSafeAssetHrefSchema = optionalNonEmptyString.refine(
  (value) =>
    value === undefined ||
    /^https?:\/\//i.test(value) ||
    (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")),
  {
    message: "Адресът на документа трябва да е https://, http:// или локален път /...",
  }
);

const optionalSafeHttpUrlSchema = optionalNonEmptyString.refine(
  (value) => value === undefined || /^https?:\/\//i.test(value),
  {
    message: "Външният адрес трябва да започва с https:// или http://",
  }
);

/** True for an absolute `http(s)://` address that the URL parser accepts. */
export function isHttpUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * An optional web address in site settings. One without `http(s)://` is
 * dropped with a build warning instead of failing the whole build, so the
 * page just hides that link. The CMS asks for `https://` before saving.
 */
function lenientOptionalHttpUrlSchema(field: string) {
  return optionalNonEmptyString.transform((value) => {
    if (value === undefined || isHttpUrl(value)) return value;
    console.warn(
      `[site settings] Ignoring ${field} "${value}": it must start with https:// (the link is hidden).`
    );
    return undefined;
  });
}

/**
 * Removes spaces and invisible characters around a pasted address; one at the
 * end is enough to make an address invalid and stop the build.
 */
export function cleanEmail(value: string): string {
  return value.replace(/[\u200b-\u200d\u2060\ufeff]/g, "").trim();
}

const emailSchema = z.string().transform(cleanEmail).pipe(z.email());

/** True for exactly one valid address, ignoring spaces around it. */
export function isEmail(value: string): boolean {
  return emailSchema.safeParse(value).success;
}

/** A CMS date as the calendar day in Sofia (see `toSofiaCalendarDate`). */
const dateStringSchema = z
  .union([z.string(), z.date()])
  .transform((value) => toSofiaCalendarDate(value) ?? "")
  .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: "Датата трябва да е във формат YYYY-MM-DD",
  });

/** An optional CMS date; empty, missing or `null` means no date. */
const optionalDateStringSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  optionalField(dateStringSchema)
);

/**
 * A list in which an item the site cannot use (e.g. a photo slot left empty
 * in the CMS) is dropped with a build warning, instead of failing the whole
 * entry, page or build. A missing list is empty.
 */
let currentContentFile: string | undefined;

/**
 * Runs `load` with `file` (e.g. `album "prolet.json"`) named in the warnings
 * of skipped list items, so the log says where to fix them.
 */
export function withContentFile<T>(file: string, load: () => T): T {
  const previous = currentContentFile;
  currentContentFile = file;
  try {
    return load();
  } finally {
    currentContentFile = previous;
  }
}

function lenientListSchema<T extends z.ZodType>(item: T, what: string) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((items) =>
      (items ?? []).flatMap((raw, index): z.output<T>[] => {
        const result = item.safeParse(raw);
        if (result.success) return [result.data];
        const where = currentContentFile ? ` in ${currentContentFile}` : "";
        console.warn(
          `[content] Skipping ${what} #${index + 1}${where}: ${result.error.issues
            .map((issue) => `${issue.path.join(".") || "item"}: ${issue.message}`)
            .join("; ")}`
        );
        return [];
      })
    );
}

export const allergenKeySchema = z.enum(ALLERGEN_KEYS);

export const mediaPhotoSchema = z.object({
  src: z.string().min(1),
  caption: optionalNonEmptyString,
});

export const resolvedMediaPhotoSchema = mediaPhotoSchema.extend({
  alt: z.string().min(1),
});

export type MediaPhoto = z.infer<typeof resolvedMediaPhotoSchema>;

// ---------------------------------------------------------------------------
// 1. SiteSettings (singleton: content/settings/site.json)
// ---------------------------------------------------------------------------

export const buildingContactSchema = z.object({
  id: z.enum(BUILDINGS),
  label: z.string().min(1),
  address: z.string().min(1),
  district: z.string().min(1),
  phone: z.string().min(1),
  email: emailSchema,
  workingHours: z.string().min(1),
  visitingHours: optionalNonEmptyString,
  mapsUrl: safeHttpUrlSchema,
  notes: optionalNonEmptyString,
});

export type BuildingContact = z.infer<typeof buildingContactSchema>;

/** An optional select left blank in TinaCMS may arrive as "" or null. */
function blankSelectToUndefined(value: unknown): unknown {
  return value === "" || value === null ? undefined : value;
}

export const ANNOUNCEMENT_KINDS = ["urgent", "info"] as const;
export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number];

export const announcementConfigSchema = z.object({
  active: switchOff,
  /** Missing, null or blank ("" from Tina's empty option) means urgent. */
  kind: z.preprocess(
    blankSelectToUndefined,
    z
      .enum(ANNOUNCEMENT_KINDS)
      .optional()
      .transform((value) => value ?? "urgent")
  ),
  message: textOrEmpty,
  linkHref: optionalNonEmptyString,
  linkLabel: optionalNonEmptyString,
  /** Last day (Sofia time, inclusive) on which the banner is shown. */
  showUntil: z
    .union([z.string(), z.date()])
    .nullish()
    .transform((value) => toSofiaCalendarDate(value)),
});

export type AnnouncementConfig = z.infer<typeof announcementConfigSchema>;

/** A Сграда choice that can also mean both buildings (closures, specialists). */
export const BUILDING_CHOICES = ["both", ...BUILDINGS] as const;
export type BuildingChoice = (typeof BUILDING_CHOICES)[number];

/** One non-working period: a single day when `to` is empty. */
export const closureSchema = z
  .object({
    from: z.union([z.string(), z.date()]),
    to: z.union([z.string(), z.date()]).nullish(),
    reason: z.string().min(1),
    /** Blank (""/null/missing) means both buildings. */
    building: z.preprocess(
      blankSelectToUndefined,
      z
        .enum(BUILDING_CHOICES)
        .optional()
        .transform((value) => value ?? "both")
    ),
    dutyKindergarten: optionalNonEmptyString,
  })
  .transform((closure, ctx) => {
    const from = toSofiaCalendarDate(closure.from);
    if (!from) {
      ctx.addIssue({
        code: "custom",
        message: "Началната дата на неработния период е задължителна",
      });
      return z.NEVER;
    }
    const to = toSofiaCalendarDate(closure.to);
    return {
      ...closure,
      from,
      to: to && to >= from ? to : from,
    };
  });

export type Closure = z.infer<typeof closureSchema>;

export const specialistSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  building: z.preprocess(
    blankSelectToUndefined,
    z.enum(BUILDING_CHOICES).optional()
  ),
  consultationHours: optionalNonEmptyString,
  phone: optionalNonEmptyString,
});

export type Specialist = z.infer<typeof specialistSchema>;

export const siteSettingsSchema = z.object({
  kindergartenName: z.string().min(1),
  shortName: z.string().min(1),
  eik: z.string().min(1),
  municipality: z.string().min(1),
  workingHours: z.string().min(1),
  email: emailSchema,
  admissionsPortalUrl: safeHttpUrlSchema,
  caisEopUrl: safeHttpUrlSchema,
  freePlacesUrl: lenientOptionalHttpUrlSchema("freePlacesUrl"),
  admissionsRegulationUrl: lenientOptionalHttpUrlSchema(
    "admissionsRegulationUrl"
  ),
  eDiaryUrl: lenientOptionalHttpUrlSchema("eDiaryUrl"),
  building1: buildingContactSchema,
  building2: buildingContactSchema,
  director: z.object({
    name: z.string().min(1),
    title: z
      .string()
      .nullish()
      .transform((value) => value?.trim() || "Директор"),
    visitingHours: z.string().min(1),
    phone: optionalNonEmptyString,
  }),
  dpo: z.object({
    name: z.string().min(1),
    email: emailSchema,
    phone: optionalNonEmptyString,
  }),
  specialists: lenientListSchema(specialistSchema, "specialist"),
  closures: lenientListSchema(closureSchema, "closure"),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

// ---------------------------------------------------------------------------
// 2. WeeklyMenu (content/menus/YYYY-MM-DD.json)
// ---------------------------------------------------------------------------

export const mealEntrySchema = z.object({
  text: textOrEmpty,
  allergens: listOrEmpty(allergenKeySchema),
});

export type MealEntry = z.infer<typeof mealEntrySchema>;

export const breakfastEntrySchema = mealEntrySchema.extend({
  snack10: optionalNonEmptyString,
});

export type BreakfastEntry = z.infer<typeof breakfastEntrySchema>;

export const mealOverrideSchema = z.object({
  text: optionalNonEmptyString,
  allergens: optionalField(z.array(allergenKeySchema)),
  clearAllergens: optionalField(z.boolean()),
});

export type MealOverride = z.infer<typeof mealOverrideSchema>;

export const breakfastOverrideSchema = mealOverrideSchema.extend({
  snack10: optionalNonEmptyString,
  clearSnack10: optionalField(z.boolean()),
});

export type BreakfastOverride = z.infer<typeof breakfastOverrideSchema>;

export const nurseryOverrideSchema = z.object({
  breakfast: optionalField(breakfastOverrideSchema),
  lunchFirst: optionalField(mealOverrideSchema),
  lunchSecond: optionalField(mealOverrideSchema),
  lunchThird: optionalField(mealOverrideSchema),
  afternoonSnack: optionalField(mealOverrideSchema),
});

export type NurseryOverride = z.infer<typeof nurseryOverrideSchema>;

export const weeklyMenuDaySchema = z.object({
  dayKey: z.enum(DAY_KEYS),
  dayLabel: z.string().min(1),
  shortLabel: z.string().min(1),
  date: z.string().min(1),
  // Meals may be left empty on a closed day (`closedNote`).
  breakfast: groupOrEmpty(breakfastEntrySchema),
  lunchFirst: groupOrEmpty(mealEntrySchema),
  lunchSecond: groupOrEmpty(mealEntrySchema),
  lunchThird: groupOrEmpty(mealEntrySchema),
  afternoonSnack: groupOrEmpty(mealEntrySchema),
  nurseryOverride: optionalField(nurseryOverrideSchema),
  /** Optional „Неучебен ден – Коледа“: the kindergarten is closed that day. */
  closedNote: optionalNonEmptyString,
});

export type WeeklyMenuDay = z.infer<typeof weeklyMenuDaySchema>;

export const weeklyMenuFileSchema = z.object({
  weekStart: dateStringSchema,
  weekEnd: dateStringSchema,
  weekLabel: z.string().min(1),
  breadNoteKindergarten: textOrEmpty,
  breadNoteNursery: textOrEmpty,
  pdfKindergarten: optionalSafeAssetHrefSchema,
  pdfNursery: optionalSafeAssetHrefSchema,
  wordPasteHelper: optionalNonEmptyString,
  days: listOrEmpty(weeklyMenuDaySchema),
});

export const weeklyMenuSchema = weeklyMenuFileSchema.extend({
  slug: z.string().min(1),
});

export type WeeklyMenu = z.infer<typeof weeklyMenuSchema>;

// ---------------------------------------------------------------------------
// 3. EventPost (content/events/YYYY-MM-DD-latin-slug.mdx)
// ---------------------------------------------------------------------------

const optionalBuildingSchema = z.preprocess(
  blankSelectToUndefined,
  z.enum(BUILDINGS).optional()
);

/**
 * Tina stores a list of references as objects (`- project: content/projects/bdp.mdx`),
 * because reference fields cannot be lists themselves.
 */
const eventProjectRefSchema = z.object({
  project: z
    .string()
    .nullish()
    .transform((value) => value?.trim() || undefined),
});

export const eventFrontmatterSchema = z.object({
  title: z.string().min(1),
  date: dateStringSchema,
  summary: z.string().min(1),
  coverImage: optionalNonEmptyString,
  gallery: lenientListSchema(mediaPhotoSchema, "photo"),
  /** Free-text start time for upcoming events, e.g. "17:00". */
  time: optionalNonEmptyString,
  building: optionalBuildingSchema,
  isParentMeeting: switchOff,
  projects: z.array(eventProjectRefSchema.nullable()).nullish(),
});

export const eventPostSchema = eventFrontmatterSchema
  .omit({ projects: true })
  .extend({
    coverAlt: z.string().min(1),
    gallery: z.array(resolvedMediaPhotoSchema).default([]),
    /** Slugs of the related Проекти (from the `projects` references). */
    projectSlugs: z.array(z.string().min(1)).default([]),
    slug: z.string().min(1),
    body: z.string(),
  });

export type EventPost = z.infer<typeof eventPostSchema>;

// ---------------------------------------------------------------------------
// 4. Document (content/documents/*.json)
// ---------------------------------------------------------------------------

/**
 * A Document has a file, an external address, both, or neither. With
 * neither it is an information-only entry (e.g. the current Обществен съвет
 * members) and must say something in `description`.
 */
export const documentFileSchema = z
  .object({
    title: z.string().min(1),
    category: z.enum(DOCUMENT_CATEGORIES),
    publishedDate: dateStringSchema,
    schoolYear: optionalNonEmptyString,
    description: optionalNonEmptyString,
    file: optionalSafeAssetHrefSchema,
    externalUrl: optionalSafeHttpUrlSchema,
    archived: switchOff,
  })
  .refine((doc) => Boolean(doc.file || doc.externalUrl || doc.description), {
    message:
      "Документ без качен файл (file) и без външен адрес (externalUrl) трябва да има кратко пояснение (description)",
  });

export const documentRecordSchema = documentFileSchema.and(
  z.object({
    slug: z.string().min(1),
  })
);

export type DocumentRecord = z.infer<typeof documentRecordSchema>;

// ---------------------------------------------------------------------------
// 5. Project (content/projects/*.mdx)
// ---------------------------------------------------------------------------

export const projectFrontmatterSchema = z.object({
  title: z.string().min(1),
  status: z.enum(PROJECT_STATUSES).default("active"),
  period: optionalNonEmptyString,
  fundingSource: optionalNonEmptyString,
  summary: z.string().min(1),
  coverImage: optionalNonEmptyString,
  gallery: lenientListSchema(mediaPhotoSchema, "photo"),
});

export const projectSchema = projectFrontmatterSchema.extend({
  coverAlt: z.string().min(1),
  gallery: z.array(resolvedMediaPhotoSchema).default([]),
  slug: z.string().min(1),
  body: z.string(),
});

export type Project = z.infer<typeof projectSchema>;

// ---------------------------------------------------------------------------
// 6. ClassroomGroup (content/groups/*.json)
// ---------------------------------------------------------------------------

export const groupTeacherSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
});

export type GroupTeacher = z.infer<typeof groupTeacherSchema>;

export const classroomGroupFileSchema = z.object({
  name: z.string().min(1),
  ageUnit: z.enum(AGE_UNITS),
  ageGroupLabel: optionalNonEmptyString,
  building: z.enum(BUILDINGS),
  teachers: lenientListSchema(groupTeacherSchema, "team member"),
  motto: optionalNonEmptyString,
  description: optionalNonEmptyString,
  photo: optionalNonEmptyString,
  order: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? 100),
});

export const classroomGroupSchema = classroomGroupFileSchema.extend({
  photoAlt: optionalNonEmptyString,
  slug: z.string().min(1),
});

export type ClassroomGroup = z.infer<typeof classroomGroupSchema>;

// ---------------------------------------------------------------------------
// 7. GalleryAlbum (content/albums/*.json)
// ---------------------------------------------------------------------------

export const galleryAlbumFileSchema = z.object({
  title: z.string().min(1),
  date: dateStringSchema,
  description: optionalNonEmptyString,
  coverImage: optionalNonEmptyString,
  photos: lenientListSchema(mediaPhotoSchema, "photo"),
});

export const galleryAlbumSchema = galleryAlbumFileSchema.extend({
  coverAlt: z.string().min(1),
  photos: z.array(resolvedMediaPhotoSchema).default([]),
  slug: z.string().min(1),
});

export type GalleryAlbum = z.infer<typeof galleryAlbumSchema>;

// ---------------------------------------------------------------------------
// 8. StaticPage (content/pages/*.mdx)
// ---------------------------------------------------------------------------

export const staticPageFrontmatterSchema = z.object({
  title: z.string().min(1),
  subtitle: optionalNonEmptyString,
  updatedAt: optionalDateStringSchema,
  gallery: lenientListSchema(mediaPhotoSchema, "photo"),
});

export const staticPageSchema = staticPageFrontmatterSchema.extend({
  gallery: z.array(resolvedMediaPhotoSchema).default([]),
  slug: z.string().min(1),
  body: z.string(),
});

export type StaticPage = z.infer<typeof staticPageSchema>;
