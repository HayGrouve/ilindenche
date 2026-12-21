import { defineConfig, type Collection, type TinaField } from "tinacms";
import {
  canonicalizeMediaUrls,
  resolveMediaCdnUrl,
  toCanonicalMediaUrls,
} from "../src/lib/media-url";
import { toSofiaCalendarDate } from "../src/lib/sofia-date";
import { slugifyBg, slugifyDatedBg } from "../src/lib/slugify-bg";
import {
  AGE_UNITS,
  AGE_UNIT_LABELS,
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  BUILDINGS,
  BUILDING_LABELS,
  DAY_KEYS,
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  isHttpUrl,
} from "../src/lib/types";
import {
  cleanSettingsEmails,
  validateEmail,
} from "./fields/email-validation";
import { setupAdmin } from "./admin";
import { getSearchConfig } from "./search";
import {
  createBulkPhotoGalleryField,
  isFormUploadingPhotos,
} from "./fields/bulk-photos/BulkPhotoGalleryField";
import { SAVE_DURING_UPLOAD_MESSAGE } from "./fields/bulk-photos/bulk-photo-upload";
import { HiddenField } from "./fields/HiddenField";
import {
  getDefaultWeeklyMenuItem,
  normalizeWeekDates,
  normalizeWeeklyMenuDays,
} from "./fields/menu-defaults";
import {
  findMenuWeekProblems,
  getMenuSlug,
  getRememberedSavedMenus,
  loadSavedMenus,
} from "./fields/menu-schedule";
import { WordMenuPasteField } from "./fields/WordMenuPasteField";
import {
  describeMissingRequiredFields,
  findMissingRequiredFields,
  withRequiredFieldUi,
  type FieldShape,
} from "./fields/required-fields";
import {
  DOCUMENT_CONTENT_MESSAGE,
  hasDocumentContent,
} from "./fields/document-content";
import { projectRowLabel } from "./fields/project-titles";
import { findSaveProblems } from "./fields/save-checks";
import { refuseSave, SaveRefusal } from "./fields/save-refusal";

const GDPR_PHOTO_CONSENT_NOTE =
  "Публикувайте само снимки с писмено родителско съгласие; не изписвайте пълни имена на деца под снимките.";

const LOCKED_FILENAME_DESCRIPTION = "Името на файла се генерира автоматично.";

const NO_FOLDERS_ALLOWED_ACTIONS = {
  createFolder: false,
  createNestedFolder: false,
};

const FIXED_COLLECTION_ALLOWED_ACTIONS = {
  create: false,
  delete: false,
  createFolder: false,
  createNestedFolder: false,
};

const EDITORIAL_RICH_TEXT_OVERRIDES = {
  toolbar: ["heading", "bold", "italic", "ul", "ol", "link"] as (
    | "heading"
    | "bold"
    | "italic"
    | "ul"
    | "ol"
    | "link"
  )[],
  headingLevels: ["h2", "h3"] as ("h2" | "h3")[],
};

const PAGE_RICH_TEXT_OVERRIDES = {
  toolbar: ["heading", "bold", "italic", "ul", "ol", "link", "table"] as (
    | "heading"
    | "bold"
    | "italic"
    | "ul"
    | "ol"
    | "link"
    | "table"
  )[],
  headingLevels: ["h2", "h3"] as ("h2" | "h3")[],
};

const allergenFieldOptions = ALLERGEN_KEYS.map((key) => ({
  value: key,
  label: ALLERGEN_LABELS[key],
}));

const documentCategoryOptions = DOCUMENT_CATEGORIES.map((category) => ({
  value: category,
  label: DOCUMENT_CATEGORY_LABELS[category],
}));

const ageUnitOptions = AGE_UNITS.map((unit) => ({
  value: unit,
  label: AGE_UNIT_LABELS[unit],
}));

const buildingOptions = BUILDINGS.map((building) => ({
  value: building,
  label: BUILDING_LABELS[building],
}));

const DAY_KEY_LABELS: Readonly<Record<string, string>> = {
  mon: "Понеделник",
  tue: "Вторник",
  wed: "Сряда",
  thu: "Четвъртък",
  fri: "Петък",
};

const dayKeyOptions = [
  { value: DAY_KEYS[0], label: "Понеделник" },
  { value: DAY_KEYS[1], label: "Вторник" },
  { value: DAY_KEYS[2], label: "Сряда" },
  { value: DAY_KEYS[3], label: "Четвъртък" },
  { value: DAY_KEYS[4], label: "Петък" },
];

/**
 * Tina `ui.validate` for an optional web address: empty is fine, anything
 * else must be a full https:// (or http://) address.
 */
function validateOptionalHttpUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  return isHttpUrl(value.trim())
    ? undefined
    : "Адресът трябва да започва с https://";
}

function localNoonIso(now: Date = new Date()): string {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    12,
    0,
    0,
    0
  ).toISOString();
}

function todayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function currentSchoolYear(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = now.getMonth();
  return month >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
}

/** CMS list label for a closure: „24.12.2026 – 02.01.2027 · Коледни празници“. */
function closureItemLabel(item: Record<string, unknown> | undefined): string {
  const formatDate = (value: unknown): string => {
    const iso =
      typeof value === "string" || value instanceof Date
        ? toSofiaCalendarDate(value)
        : undefined;
    if (!iso) return "";
    const [year, month, day] = iso.split("-");
    return `${day}.${month}.${year}`;
  };
  const from = formatDate(item?.from);
  const to = formatDate(item?.to);
  const dates = from && to && to !== from ? `${from} – ${to}` : from;
  const reason = typeof item?.reason === "string" ? item.reason.trim() : "";
  return [dates, reason].filter(Boolean).join(" · ") || "Неработен период";
}

function createMealFields(
  includeSnack10 = false,
  isOverride = false
): TinaField[] {
  const fields: TinaField[] = [
    {
      type: "string",
      name: "text",
      label: "Ястие",
      ui: { component: "textarea" },
    },
  ];

  if (includeSnack10) {
    fields.push({
      type: "string",
      name: "snack10",
      label: "Подкрепителна закуска в 10:00 ч.",
      description: "Напр. „Плод Био Портокал“, „Ябълка“ или „Сирене“.",
    });
    if (isOverride) {
      fields.push({
        type: "boolean",
        name: "clearSnack10",
        label: "Без подкрепителна закуска в 10:00 ч. за Ясла",
        ui: { component: HiddenField },
      });
    }
  }

  fields.push({
    type: "string",
    name: "allergens",
    label: "Алергени",
    list: true,
    options: allergenFieldOptions,
  });

  if (isOverride) {
    fields.push({
      type: "boolean",
      name: "clearAllergens",
      label: "Без алергени за Ясла",
      ui: { component: HiddenField },
    });
  }

  return fields;
}

function createBuildingContactFields(
  name: "building1" | "building2",
  label: string
): TinaField {
  return {
    type: "object",
    name,
    label,
    fields: [
      {
        type: "string",
        name: "id",
        label: "Идентификатор",
        options: buildingOptions,
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "label",
        label: "Наименование",
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "address",
        label: "Адрес",
        required: true,
      },
      {
        type: "string",
        name: "district",
        label: "Район",
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "phone",
        label: "Телефон",
        required: true,
      },
      {
        type: "string",
        name: "email",
        label: "Електронна поща",
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "workingHours",
        label: "Работно време",
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "visitingHours",
        label: "Приемно време",
      },
      {
        type: "string",
        name: "mapsUrl",
        label: "Връзка към Google Карти",
        required: true,
        ui: { component: HiddenField },
      },
      {
        type: "string",
        name: "notes",
        label: "Допълнителна бележка",
      },
    ],
  };
}

function createGalleryField(
  uploadFolder: string,
  label = "Снимки към събитието",
  name = "gallery"
): TinaField {
  return {
    type: "object",
    name,
    label,
    description: GDPR_PHOTO_CONSENT_NOTE,
    list: true,
    ui: {
      // Tina's usual list plus „Добавете няколко снимки“ (upload many at once).
      // Also names each photo by caption, else „Снимка 3 · file.webp“.
      component: createBulkPhotoGalleryField({
        uploadFolder,
        consentNote: GDPR_PHOTO_CONSENT_NOTE,
      }),
    },
    fields: [
      {
        type: "image",
        name: "src",
        label: "Снимка",
        description: GDPR_PHOTO_CONSENT_NOTE,
        uploadDir: () => uploadFolder,
        required: true,
      },
      {
        type: "string",
        name: "caption",
        label: "Надпис под снимката",
        description: "Не изписвайте пълни имена на деца.",
      },
    ],
  };
}

/**
 * Image/PDF fields store the canonical `https://media.ilindenche.net/...` URL
 * but preview through `NEXT_PUBLIC_S3_CDN_URL` (the `*.r2.dev` staging URL
 * before launch), so previews keep working in the editor during staging.
 */
function withCanonicalMediaFieldUi(fields: TinaField[]): TinaField[] {
  return fields.map((field) => {
    if (field.type === "image") {
      return {
        ...field,
        ui: {
          ...field.ui,
          format: (value: string) => resolveMediaCdnUrl(value) ?? "",
          parse: (value: string) => (value ? toCanonicalMediaUrls(value) : ""),
        },
      } as TinaField;
    }
    if (field.type === "object" && "fields" in field && Array.isArray(field.fields)) {
      return { ...field, fields: withCanonicalMediaFieldUi(field.fields) } as TinaField;
    }
    return field;
  });
}

/** Required fields a collection's `beforeSubmit` fills in when empty. */
const FILLED_ON_SAVE: Readonly<Record<string, readonly string[]>> = {
  // `normalizeWeekDates`: Friday and the period follow from Monday.
  menu: ["weekLabel", "weekEnd"],
};

type BeforeSubmitArgs = Parameters<
  NonNullable<NonNullable<Collection["ui"]>["beforeSubmit"]>
>[0];

/**
 * A collection's checks on Save that need more than the values (the saved
 * entries, the form): their problems join the others in one message.
 */
const COLLECTION_SAVE_CHECKS: Readonly<
  Record<
    string,
    (args: BeforeSubmitArgs, values: Record<string, unknown>) => Promise<string[]>
  >
> = {
  menu: async ({ cms, form }, values) =>
    findMenuWeekProblems(
      {
        ...values,
        slug: form.crudType === "create" ? undefined : getMenuSlug(form.path),
        savedWeekStart: form.initialValues?.weekStart,
        savedDays: form.initialValues?.days,
        savedPdfKindergarten: form.initialValues?.pdfKindergarten,
        savedPdfNursery: form.initialValues?.pdfNursery,
      },
      // Without the list the other checks still run.
      await loadSavedMenus(cms).catch(() => [])
    ),
};

/**
 * Required fields get a „*“ and a Bulgarian message, and Save is refused,
 * with the names of the empty fields and the collection's own checks
 * (`save-checks.ts`, `COLLECTION_SAVE_CHECKS`), all in one message. TinaCMS
 * itself lets a blank new form be saved, and the site cannot use such an
 * entry.
 */
function withRequiredFields(collections: Collection[]): Collection[] {
  const isHidden = (field: FieldShape) => field.ui?.component === HiddenField;
  return collections.map((collection) => {
    if (!("fields" in collection) || !Array.isArray(collection.fields)) {
      return collection;
    }
    const fields = collection.fields as unknown as FieldShape[];
    const filledOnSave = new Set(FILLED_ON_SAVE[collection.name] ?? []);
    const existingBeforeSubmit = collection.ui?.beforeSubmit;
    return {
      ...collection,
      fields: withRequiredFieldUi(fields, isHidden, (field) =>
        filledOnSave.has(field.name)
      ) as unknown as TinaField[],
      ui: {
        ...collection.ui,
        // After the collection's own step, which may fill fields in (e.g. a
        // menu's period and Friday from its Monday).
        beforeSubmit: async (args) => {
          if (args.form && isFormUploadingPhotos(args.form)) {
            refuseSave(args.cms, [SAVE_DURING_UPLOAD_MESSAGE]);
          }
          let values = args.values as Record<string, unknown>;
          const ownProblems: string[] = [];
          try {
            values = ((await existingBeforeSubmit?.(args)) ?? values) as Record<
              string,
              unknown
            >;
          } catch (error) {
            if (!(error instanceof SaveRefusal)) throw error;
            ownProblems.push(...error.problems);
          }
          const ownChecks = COLLECTION_SAVE_CHECKS[collection.name];
          const problems = [
            describeMissingRequiredFields(
              findMissingRequiredFields(fields, values)
            ),
            ...ownProblems,
            ...(ownChecks ? await ownChecks(args, values) : []),
            ...findSaveProblems(collection.name, values),
          ].filter((problem): problem is string => Boolean(problem));
          if (problems.length > 0) refuseSave(args.cms, problems);
          return values;
        },
      },
    } as Collection;
  });
}

/**
 * Makes every collection save media under the canonical
 * `https://media.ilindenche.net/...` origin. The staging media handler hands
 * out `https://pub-<id>.r2.dev/...` URLs, which break once the R2 development
 * URL is disabled at launch. Image fields are handled by their `parse` hook;
 * `beforeSubmit` also catches links in rich text and any other string field.
 */
function withCanonicalMediaUrls(collections: Collection[]): Collection[] {
  return collections.map((collection) => {
    const existingBeforeSubmit = collection.ui?.beforeSubmit;
    return {
      ...collection,
      ...("fields" in collection && Array.isArray(collection.fields)
        ? { fields: withCanonicalMediaFieldUi(collection.fields) }
        : {}),
      ui: {
        ...collection.ui,
        beforeSubmit: async (args) => {
          const nextValues = (await existingBeforeSubmit?.(args)) ?? args.values;
          return canonicalizeMediaUrls(nextValues);
        },
      },
    } as Collection;
  });
}

const branch =
  process.env.NEXT_PUBLIC_TINA_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.HEAD ||
  "main";

const search = getSearchConfig();

export default defineConfig({
  branch,
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,
  cmsCallback: (cms) => setupAdmin(cms),
  ui: { optOutOfUpdateCheck: true },
  ...(search ? { search } : {}),
  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  media: {
    loadCustomStore: async () => {
      const { IlindencheR2MediaStore } = await import(
        "./media/ilindenche-r2-media-store"
      );
      return IlindencheR2MediaStore;
    },
  },
  schema: {
    collections: withCanonicalMediaUrls(withRequiredFields([
      // 1. WeeklyMenu (Седмично меню)
      {
        name: "menu",
        label: "Седмично меню",
        path: "content/menus",
        format: "json",
        // The first week without a menu (the list loads the saved ones).
        defaultItem: () =>
          getDefaultWeeklyMenuItem(new Date(), getRememberedSavedMenus()),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) => {
              const { weekStart } = normalizeWeekDates(values ?? {});
              return weekStart ?? slugifyDatedBg(undefined, "menyu");
            },
          },
          beforeSubmit: async ({ values, form }) => {
            const nextValues: Record<string, unknown> = {
              ...values,
              ...normalizeWeekDates(values),
            };
            const isNew = form.crudType === "create";
            // The week checks run with the other save checks
            // (`COLLECTION_SAVE_CHECKS`), so all problems come in one message.

            // TinaCMS keeps the old name once a save has been refused.
            if (isNew && nextValues.weekStart) {
              nextValues.filename = nextValues.weekStart;
            }

            if (Array.isArray(nextValues.days)) {
              nextValues.days = normalizeWeeklyMenuDays(
                nextValues.days as readonly {
                  dayKey?: string;
                  dayLabel?: string;
                  shortLabel?: string;
                }[]
              );
            }

            return nextValues;
          },
        },
        fields: [
          {
            type: "string",
            name: "wordPasteHelper",
            label: "Поставете от Word",
            description:
              "Бързо попълване на 5-те дни чрез копиране на таблицата от Word.",
            ui: {
              component: WordMenuPasteField,
            },
          },
          {
            type: "string",
            name: "weekLabel",
            label: "Период на менюто (заглавие)",
            description:
              "Напр. „07.12 – 11.12.2026“. Попълва се само от датата на понеделника; ако го изтриете, се попълва отново при запазване.",
            isTitle: true,
            required: true,
          },
          {
            type: "datetime",
            name: "weekStart",
            label: "Понеделник (начална дата)",
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "datetime",
            name: "weekEnd",
            label: "Петък (крайна дата)",
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "string",
            name: "breadNoteKindergarten",
            label: "Бележка за хляб – Детска градина",
            description:
              "Напр. „Пон. и Сряда – Пълнозърнест хляб; Вт., Четв. и Петък – Добруджа хляб“.",
          },
          {
            type: "string",
            name: "breadNoteNursery",
            label: "Бележка за хляб – Ясла",
            description: "Напр. „Пон.–Петък – Добруджа хляб“.",
          },
          {
            type: "object",
            name: "days",
            label: "Дни от седмицата (Понеделник – Петък)",
            list: true,
            ui: {
              itemProps: (item) => {
                const label =
                  item?.dayLabel ||
                  (typeof item?.dayKey === "string"
                    ? DAY_KEY_LABELS[item.dayKey]
                    : undefined);
                return {
                  label: label
                    ? `${label}${item?.date ? ` (${item.date})` : ""}`
                    : "Ден от седмицата",
                };
              },
            },
            fields: [
              {
                type: "string",
                name: "dayKey",
                label: "Ден от седмицата",
                options: dayKeyOptions,
                required: true,
              },
              {
                type: "string",
                name: "dayLabel",
                label: "Ден",
                ui: { component: HiddenField },
              },
              {
                type: "string",
                name: "shortLabel",
                label: "Съкращение",
                ui: { component: HiddenField },
              },
              {
                type: "string",
                name: "date",
                label: "Дата (напр. 07.12)",
                required: true,
              },
              {
                type: "string",
                name: "closedNote",
                label: "Неучебен ден / затворено (по избор)",
                description:
                  "Попълнете само ако в този ден градината не работи, напр. „Неучебен ден – Коледа“. Тогава на сайта вместо ястията се показва този текст. Ястията за деня може да останат празни.",
              },
              {
                type: "object",
                name: "breakfast",
                label: "Закуска и 10:00 ч.",
                fields: createMealFields(true),
              },
              {
                type: "object",
                name: "lunchFirst",
                label: "Обяд I (супа / предястие)",
                fields: createMealFields(false),
              },
              {
                type: "object",
                name: "lunchSecond",
                label: "Обяд II (основно ястие)",
                fields: createMealFields(false),
              },
              {
                type: "object",
                name: "lunchThird",
                label: "Обяд III (десерт / плод)",
                fields: createMealFields(false),
              },
              {
                type: "object",
                name: "afternoonSnack",
                label: "Следобедна закуска",
                fields: createMealFields(false),
              },
              {
                type: "object",
                name: "nurseryOverride",
                label: "Разлика за Ясла (попълва се само при промяна)",
                description:
                  "Оставете празно, ако ястието за Ясла съвпада с Детска градина.",
                fields: [
                  {
                    type: "object",
                    name: "breakfast",
                    label: "Закуска – разлика за Ясла",
                    fields: createMealFields(true, true),
                  },
                  {
                    type: "object",
                    name: "lunchFirst",
                    label: "Обяд I – разлика за Ясла",
                    fields: createMealFields(false, true),
                  },
                  {
                    type: "object",
                    name: "lunchSecond",
                    label: "Обяд II – разлика за Ясла",
                    fields: createMealFields(false, true),
                  },
                  {
                    type: "object",
                    name: "lunchThird",
                    label: "Обяд III – разлика за Ясла",
                    fields: createMealFields(false, true),
                  },
                  {
                    type: "object",
                    name: "afternoonSnack",
                    label: "Следобедна закуска – разлика за Ясла",
                    fields: createMealFields(false, true),
                  },
                ],
              },
            ],
          },
          {
            type: "image",
            name: "pdfKindergarten",
            label: "PDF документ – Детска градина (по избор / резервен вариант)",
            description:
              "Използвайте, ако желаете да добавите подписания PDF документ или нямате време да въведете таблицата.",
            accept: "pdf",
            uploadDir: () => "menus",
          },
          {
            type: "image",
            name: "pdfNursery",
            label: "PDF документ – Ясла (по избор / резервен вариант)",
            description: "Официален PDF документ за звено Ясла.",
            accept: "pdf",
            uploadDir: () => "menus",
          },
        ],
      },

      // 2. EventPost (Събития)
      {
        name: "event",
        label: "Събития",
        path: "content/events",
        format: "mdx",
        defaultItem: () => ({
          date: localNoonIso(),
        }),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) =>
              slugifyDatedBg(
                typeof values?.date === "string" ? values.date : undefined,
                typeof values?.title === "string" ? values.title : "sabitie"
              ),
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Заглавие на събитието",
            isTitle: true,
            required: true,
          },
          {
            type: "datetime",
            name: "date",
            label: "Дата на събитието",
            description:
              "Може да е и бъдеща дата: до този ден събитието се показва в „Предстоящи събития“, а след това – в „Последни събития“.",
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "string",
            name: "time",
            label: "Начален час (по избор)",
            description:
              "Напр. „17:00“. Попълнете за предстоящо събитие; оставете празно, ако часът не е важен.",
          },
          {
            type: "string",
            name: "building",
            label: "Сграда (по избор)",
            description:
              "Изберете, ако събитието е само в едната сграда. Оставете празно, ако е в двете или не е важно.",
            options: buildingOptions,
          },
          {
            type: "boolean",
            name: "isParentMeeting",
            label: "Това е родителска среща",
            description:
              "Отметнете, за да се покаже събитието и на страница „Родителски срещи“, докато датата му не мине.",
          },
          {
            type: "string",
            name: "summary",
            label: "Кратко резюме",
            description:
              "1–2 изречения, които се показват в списъка със събития и на началната страница.",
            ui: { component: "textarea" },
            required: true,
          },
          {
            type: "image",
            name: "coverImage",
            label: "Водеща снимка (по избор)",
            description: `${GDPR_PHOTO_CONSENT_NOTE} За предстоящо събитие може да остане празна.`,
            uploadDir: () => "events",
          },
          createGalleryField("events", "Снимки към събитието"),
          {
            type: "object",
            name: "projects",
            label: "Свързани проекти (по избор)",
            description:
              "Ако събитието е част от проект, изберете го тук. Събитието ще се покаже на страницата на проекта в „Свързани събития“.",
            list: true,
            ui: {
              itemProps: (item) => ({ label: projectRowLabel(item?.project) }),
            },
            fields: [
              {
                type: "reference",
                name: "project",
                label: "Проект",
                collections: ["project"],
                ui: {
                  // The project's title instead of its file path.
                  optionComponent: (values, sys) =>
                    typeof values?.title === "string" && values.title.trim()
                      ? values.title
                      : sys?.filename,
                },
              },
            ],
          },
          {
            type: "rich-text",
            name: "body",
            label: "Текст на събитието",
            isBody: true,
            overrides: EDITORIAL_RICH_TEXT_OVERRIDES,
          },
        ],
      },

      // 3. AnnouncementBanner (Извънредно съобщение — singleton)
      {
        name: "announcement",
        label: "Извънредно съобщение",
        path: "content/announcement",
        format: "json",
        ui: {
          allowedActions: FIXED_COLLECTION_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
          },
        },
        fields: [
          {
            type: "boolean",
            name: "active",
            label: "Показване на извънредното съобщение",
            description:
              "Включете при извънредни промени, срокове за прием, Ден на отворените врати или важни уведомления към родителите.",
          },
          {
            type: "string",
            name: "kind",
            label: "Вид на съобщението",
            description:
              "„Извънредно“ – затваряне, авария, грипна ваканция. „Информация“ – Ден на отворените врати, срокове за прием и други планирани новини. Видът се изписва пред текста. Ако оставите полето празно, съобщението се показва като „Извънредно“.",
            options: [
              { value: "urgent", label: "Извънредно" },
              { value: "info", label: "Информация" },
            ],
          },
          {
            type: "string",
            name: "message",
            label: "Текст на съобщението",
            description: "Пишете кратко и учтиво във формално „Вие“.",
            ui: { component: "textarea" },
          },
          {
            type: "string",
            name: "linkHref",
            label: "Връзка за подробности (по избор)",
            description: "Напр. /za-roditelite/priem или https://kg.sofia.bg/",
          },
          {
            type: "string",
            name: "linkLabel",
            label: "Текст на връзката (по избор)",
          },
          {
            type: "datetime",
            name: "showUntil",
            label: "Показване до (по избор)",
            description:
              "Последният ден, в който съобщението се вижда. След тази дата то се скрива само, дори превключвателят да е включен. Оставете празно, ако ще го изключите ръчно.",
            // Without `false` Tina shows today's date in an empty field and
            // puts today back when the date is cleared.
            required: false,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
        ],
      },

      // 4. Document (Документи) — named `officialDocument` because `document`
      // is a reserved root field in TinaCMS's built-in GraphQL schema.
      {
        name: "officialDocument",
        label: "Документи",
        path: "content/documents",
        format: "json",
        defaultItem: () => ({
          publishedDate: localNoonIso(),
          schoolYear: currentSchoolYear(),
          archived: false,
        }),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) =>
              slugifyBg(
                typeof values?.title === "string" ? values.title : "dokument"
              ) || "dokument",
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Наименование на документа",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "category",
            label: "Категория документи",
            options: documentCategoryOptions,
            required: true,
          },
          {
            type: "datetime",
            name: "publishedDate",
            label: "Дата на публикуване",
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "string",
            name: "schoolYear",
            label: "Учебна / бюджетна година",
            description: "Напр. „2026/2027“ или „2026“.",
          },
          {
            type: "string",
            name: "description",
            label: "Кратко пояснение",
            description:
              "По избор, ако качите PDF документ или въведете външен адрес. Без тях това е информационен запис (напр. актуален състав на Обществения съвет) и текстът тук е задължителен.",
            ui: {
              component: "textarea",
              // Shown once she has typed here; before that Save explains it.
              validate: (value, allValues, meta) => {
                if (hasDocumentContent({ ...allValues, description: value })) {
                  return undefined;
                }
                const state = meta as { modified?: boolean; touched?: boolean };
                return state?.modified || state?.touched
                  ? DOCUMENT_CONTENT_MESSAGE
                  : undefined;
              },
            },
          },
          {
            type: "image",
            name: "file",
            label: "PDF документ (по избор)",
            description:
              "Качете официалния PDF документ. Качва се директно без преоразмеряване. Оставете празно за информационен запис без файл.",
            accept: "pdf",
            uploadDir: () => "documents",
          },
          {
            type: "string",
            name: "externalUrl",
            label: "Външен адрес (по избор)",
            description:
              "Напр. директен адрес към ЦАИС ЕОП (https://app.eop.bg/...) или портал на Столична община. Не въвеждайте адрес на страница от този сайт.",
            ui: { validate: validateOptionalHttpUrl },
          },
          {
            type: "boolean",
            name: "archived",
            label: "Преместете в „Архив“",
            description:
              "Отметнете за по-стари отчети и стратегии. Архивираните документи остават достъпни чрез превключвателя „Архив“.",
          },
        ],
      },

      // 5. GalleryAlbum (Албуми)
      {
        name: "album",
        label: "Албуми (Галерия)",
        path: "content/albums",
        format: "json",
        defaultItem: () => ({
          date: localNoonIso(),
        }),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) =>
              slugifyBg(
                typeof values?.title === "string" ? values.title : "album"
              ) || "album",
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Заглавие на албума",
            isTitle: true,
            required: true,
          },
          {
            type: "datetime",
            name: "date",
            label: "Дата",
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "string",
            name: "description",
            label: "Кратко описание",
            ui: { component: "textarea" },
          },
          {
            type: "image",
            name: "coverImage",
            label: "Корица на албума",
            description: GDPR_PHOTO_CONSENT_NOTE,
            uploadDir: () => "albums",
          },
          createGalleryField("albums", "Снимки в албума", "photos"),
        ],
      },

      // 6. ClassroomGroup (Групи)
      {
        name: "group",
        label: "Групи",
        path: "content/groups",
        format: "json",
        defaultItem: () => ({
          ageUnit: "kindergarten",
          building: "building-1",
          order: 100,
        }),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) => {
              const raw =
                typeof values?.name === "string" ? values.name : "grupa";
              const slug = slugifyBg(raw);
              return slug.startsWith("grupa-") ? slug : `grupa-${slug}`;
            },
          },
        },
        fields: [
          {
            type: "string",
            name: "name",
            label: "Име на групата",
            description: "Напр. „Група „Мечо Пух““.",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "ageUnit",
            label: "Звено",
            options: ageUnitOptions,
            required: true,
          },
          {
            type: "string",
            name: "ageGroupLabel",
            label: "Възрастова група",
            description:
              "Напр. „Яслена група“, „Първа група“, „Четвърта подготвителна група“.",
          },
          {
            type: "string",
            name: "building",
            label: "Сграда",
            options: buildingOptions,
            required: true,
          },
          {
            type: "object",
            name: "teachers",
            label: "Педагогически и помощен екип",
            list: true,
            ui: {
              itemProps: (item) => ({
                label: item?.name
                  ? `${item.name}${item.role ? ` – ${item.role}` : ""}`
                  : "Служител",
              }),
            },
            fields: [
              {
                type: "string",
                name: "name",
                label: "Име и фамилия",
                required: true,
              },
              {
                type: "string",
                name: "role",
                label: "Длъжност",
                description:
                  "Напр. „Старши учител“, „Учител“, „Медицинска сестра“, „Помощник-възпитател“.",
                required: true,
              },
            ],
          },
          {
            type: "string",
            name: "motto",
            label: "Девиз на групата",
          },
          {
            type: "string",
            name: "description",
            label: "Представяне на групата",
            ui: { component: "textarea" },
          },
          {
            type: "image",
            name: "photo",
            label: "Снимка на групата / занималнята",
            description: GDPR_PHOTO_CONSENT_NOTE,
            uploadDir: () => "groups",
          },
          {
            type: "number",
            name: "order",
            label: "Подредба в списъка",
            ui: { component: HiddenField },
          },
        ],
      },

      // 7. Project (Проекти)
      {
        name: "project",
        label: "Проекти",
        path: "content/projects",
        format: "mdx",
        defaultItem: () => ({
          status: "active",
        }),
        ui: {
          allowedActions: NO_FOLDERS_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            slugify: (values) =>
              slugifyBg(
                typeof values?.title === "string" ? values.title : "proekt"
              ) || "proekt",
          },
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Пълно наименование на проекта",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "status",
            label: "Статус на проекта",
            required: true,
            options: [
              { value: "active", label: "Активен" },
              { value: "archived", label: "Приключен / Архив" },
            ],
          },
          {
            type: "string",
            name: "period",
            label: "Период на изпълнение",
            description: "Напр. „2024 – 2027“.",
          },
          {
            type: "string",
            name: "fundingSource",
            label: "Финансираща програма / институция",
          },
          {
            type: "string",
            name: "summary",
            label: "Кратко описание",
            ui: { component: "textarea" },
            required: true,
          },
          {
            type: "image",
            name: "coverImage",
            label: "Водеща снимка / лого на проекта",
            description: GDPR_PHOTO_CONSENT_NOTE,
            uploadDir: () => "projects",
          },
          createGalleryField("projects", "Снимки към проекта"),
          {
            type: "rich-text",
            name: "body",
            label: "Подробна информация за проекта",
            isBody: true,
            overrides: EDITORIAL_RICH_TEXT_OVERRIDES,
          },
        ],
      },

      // 8. StaticPage (Страници)
      {
        name: "page",
        label: "Страници",
        path: "content/pages",
        format: "mdx",
        ui: {
          allowedActions: FIXED_COLLECTION_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
            // The list offers no new page, but a new-page address still opens
            // the form. Without a name Tina greys out Save and says nothing;
            // with one, Save says which field is missing.
            slugify: (values) =>
              slugifyBg(
                typeof values?.title === "string" ? values.title : "stranitsa"
              ) || "stranitsa",
          },
          beforeSubmit: async ({ values }) => ({
            ...values,
            updatedAt: todayIsoDate(),
          }),
        },
        fields: [
          {
            type: "string",
            name: "title",
            label: "Заглавие на страницата",
            isTitle: true,
            required: true,
          },
          {
            type: "string",
            name: "subtitle",
            label: "Подзаглавие / уводно изречение",
          },
          {
            type: "datetime",
            name: "updatedAt",
            label: "Дата на последна актуализация",
            ui: {
              component: HiddenField,
            },
          },
          {
            type: "rich-text",
            name: "body",
            label: "Съдържание на страницата",
            isBody: true,
            overrides: PAGE_RICH_TEXT_OVERRIDES,
          },
          createGalleryField(
            "pages",
            "Снимки (по избор, показват се под текста)"
          ),
        ],
      },

      // 9. SiteSettings (Настройки на сайта — singleton)
      {
        name: "siteSettings",
        label: "Настройки на сайта",
        path: "content/settings",
        format: "json",
        ui: {
          allowedActions: FIXED_COLLECTION_ALLOWED_ACTIONS,
          filename: {
            readonly: true,
            description: LOCKED_FILENAME_DESCRIPTION,
          },
          beforeSubmit: async ({ values }) => {
            let nextValues: Record<string, unknown>;
            try {
              nextValues = cleanSettingsEmails(values);
            } catch (error) {
              // Shown with the other problems (`withRequiredFields`).
              throw new SaveRefusal([(error as Error).message]);
            }
            const email = nextValues.email;
            const workingHours = nextValues.workingHours;

            if (
              nextValues.building1 &&
              typeof nextValues.building1 === "object"
            ) {
              nextValues.building1 = {
                ...(nextValues.building1 as Record<string, unknown>),
                ...(typeof email === "string" ? { email } : {}),
                ...(typeof workingHours === "string" ? { workingHours } : {}),
              };
            }

            if (
              nextValues.building2 &&
              typeof nextValues.building2 === "object"
            ) {
              nextValues.building2 = {
                ...(nextValues.building2 as Record<string, unknown>),
                ...(typeof email === "string" ? { email } : {}),
                ...(typeof workingHours === "string" ? { workingHours } : {}),
              };
            }

            return nextValues;
          },
        },
        fields: [
          {
            type: "string",
            name: "kindergartenName",
            label: "Пълно наименование на детската градина",
            required: true,
            ui: { component: HiddenField },
          },
          {
            type: "string",
            name: "shortName",
            label: "Кратко наименование",
            required: true,
            ui: { component: HiddenField },
          },
          {
            type: "string",
            name: "eik",
            label: "ЕИК (БУЛСТАТ)",
            required: true,
            ui: { component: HiddenField },
          },
          {
            type: "string",
            name: "municipality",
            label: "Община и район",
            required: true,
            ui: { component: HiddenField },
          },
          {
            type: "string",
            name: "workingHours",
            label: "Общо работно време",
            description:
              "Прилага се автоматично и за двете сгради при запазване.",
            required: true,
          },
          {
            type: "string",
            name: "email",
            label: "Официална електронна поща",
            description:
              "Прилага се автоматично и за двете сгради при запазване. Само един адрес.",
            required: true,
            ui: { validate: validateEmail },
          },
          {
            type: "string",
            name: "admissionsPortalUrl",
            label: "Портал за прием (ИСОДЗ)",
            required: true,
            ui: { component: HiddenField },
          },
          {
            type: "string",
            name: "caisEopUrl",
            label: "Адрес на Профил на купувача (ЦАИС ЕОП)",
            required: true,
            ui: { component: HiddenField },
          },
          createBuildingContactFields("building1", "Сграда 1"),
          createBuildingContactFields("building2", "Сграда 2"),
          {
            type: "object",
            name: "director",
            label: "Ръководство (Директор)",
            fields: [
              {
                type: "string",
                name: "name",
                label: "Име и фамилия",
                required: true,
              },
              {
                type: "string",
                name: "title",
                label: "Длъжност",
                ui: { component: HiddenField },
              },
              {
                type: "string",
                name: "visitingHours",
                label: "Приемно време за родители",
                required: true,
              },
              {
                type: "string",
                name: "phone",
                label: "Служебен телефон",
              },
            ],
          },
          {
            type: "object",
            name: "dpo",
            label: "Длъжностно лице по защита на данните (ДЛЗД)",
            fields: [
              {
                type: "string",
                name: "name",
                label: "Име / Организация",
                required: true,
              },
              {
                type: "string",
                name: "email",
                label: "Електронна поща",
                description: "Само един адрес.",
                required: true,
                ui: { validate: validateEmail },
              },
              {
                type: "string",
                name: "phone",
                label: "Телефон (по избор)",
              },
            ],
          },
          {
            type: "string",
            name: "freePlacesUrl",
            label: "Свободни места в kg.sofia.bg (по избор)",
            description:
              "Адресът на страницата на ДГ № 52 в kg.sofia.bg. Отворете kg.sofia.bg, намерете нашата градина и копирайте адреса от браузъра. Бутонът „Свободни места“ на страница „Прием“ води тук; ако полето е празно, води към началото на kg.sofia.bg.",
            ui: { validate: validateOptionalHttpUrl },
          },
          {
            type: "string",
            name: "admissionsRegulationUrl",
            label: "Наредба за прием на Столична община (по избор)",
            description:
              "Адрес на актуалната наредба за прием. Показва се като бутон на страница „Прием“. Оставете празно, за да скриете бутона.",
            ui: { validate: validateOptionalHttpUrl },
          },
          {
            type: "string",
            name: "eDiaryUrl",
            label: "Електронен дневник (по избор)",
            description:
              "Адрес на електронния дневник, напр. https://kids.onebook.bg/. Когато е попълнен, връзката „Електронен дневник“ се показва в менюто „За родителите“ и в долната част на сайта. Оставете празно, за да я скриете.",
            ui: { validate: validateOptionalHttpUrl },
          },
          {
            type: "object",
            name: "specialists",
            label: "Специалисти и администрация",
            description:
              "Показват се на страница „Екип и групи“ между ръководството и групите. Добавете само хората, които са съгласни името им да бъде публикувано. Когато списъкът е празен, разделът не се показва.",
            list: true,
            ui: {
              itemProps: (item) => ({
                label: item?.name
                  ? `${item.name}${item.role ? ` – ${item.role}` : ""}`
                  : "Специалист",
              }),
            },
            fields: [
              {
                type: "string",
                name: "name",
                label: "Име и фамилия",
                required: true,
              },
              {
                type: "string",
                name: "role",
                label: "Длъжност",
                description:
                  "Напр. „Логопед“, „Ресурсен учител“, „Музикален ръководител“, „Медицинска сестра“, „Счетоводител“. Когато длъжността съдържа „медицинска сестра“ (или „мед. сестра“), контактът се показва и на страница „Отсъствия и болест“.",
                required: true,
              },
              {
                type: "string",
                name: "building",
                label: "Сграда (по избор)",
                options: [
                  { value: "both", label: "Сграда 1 и Сграда 2" },
                  ...buildingOptions,
                ],
              },
              {
                type: "string",
                name: "consultationHours",
                label: "Часове за консултации (по избор)",
                description: "Напр. „Вторник, 15:30 – 16:30 ч.“",
              },
              {
                type: "string",
                name: "phone",
                label: "Телефон за връзка (по избор)",
                description:
                  "Служебен телефон, на който родителите могат да се обадят. Напр. „+359 2 426 37 77“ или „0887 625 115“.",
              },
            ],
          },
          {
            type: "object",
            name: "closures",
            label: "Неработни дни и ваканции",
            description:
              "Дните, в които детската градина не работи. Показват се в таблица на страница „Празничен календар“, а най-близкият – на началната страница. Отминалите дати се скриват сами.",
            list: true,
            ui: {
              itemProps: (item) => ({
                label: closureItemLabel(item),
              }),
              // The date picker shows today for an empty start date, so save it.
              defaultItem: () => ({ from: localNoonIso() }),
            },
            fields: [
              {
                type: "datetime",
                name: "from",
                label: "От дата",
                required: true,
                ui: {
                  dateFormat: "DD.MM.YYYY",
                },
              },
              {
                type: "datetime",
                name: "to",
                label: "До дата (включително)",
                description: "Оставете празно, ако е само един ден.",
                // An empty date shows as empty, not as today.
                required: false,
                ui: {
                  dateFormat: "DD.MM.YYYY",
                },
              },
              {
                type: "string",
                name: "reason",
                label: "Повод",
                description:
                  "Напр. „Коледни празници“, „Национален празник“, „Лятна ваканция“.",
                required: true,
              },
              {
                type: "string",
                name: "building",
                label: "Коя сграда не работи (по избор)",
                description:
                  "Оставете празно, когато не работят и двете сгради.",
                options: [
                  { value: "both", label: "Сграда 1 и Сграда 2" },
                  ...buildingOptions,
                ],
              },
              {
                type: "string",
                name: "dutyKindergarten",
                label: "Дежурна детска градина (по избор)",
                description:
                  "Коя градина приема децата през този период: наименование и адрес.",
              },
            ],
          },
        ],
      },
    ])),
  },
});
