import { defineConfig, type TinaField } from "tinacms";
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
} from "../src/lib/types";
import { WordMenuPasteField } from "./fields/WordMenuPasteField";

const GDPR_PHOTO_CONSENT_NOTE =
  "Публикувайте само снимки с писмено родителско съгласие; не изписвайте пълни имена на деца под снимките.";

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

const dayKeyOptions = [
  { value: DAY_KEYS[0], label: "Понеделник" },
  { value: DAY_KEYS[1], label: "Вторник" },
  { value: DAY_KEYS[2], label: "Сряда" },
  { value: DAY_KEYS[3], label: "Четвъртък" },
  { value: DAY_KEYS[4], label: "Петък" },
];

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
        description:
          "Отметнете, ако за Ясла няма подкрепителна закуска в 10:00 ч.",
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
      description:
        "Отметнете, ако ястието за Ясла не съдържа алергени (премахва наследените от Детска градина).",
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
      },
      {
        type: "string",
        name: "label",
        label: "Наименование",
        required: true,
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
      },
      {
        type: "string",
        name: "workingHours",
        label: "Работно време",
        required: true,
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
  label = "Снимки към събитието"
): TinaField {
  return {
    type: "object",
    name: "gallery",
    label,
    description: GDPR_PHOTO_CONSENT_NOTE,
    list: true,
    ui: {
      itemProps: (item) => ({
        label: item?.caption || item?.alt || "Снимка",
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
        name: "alt",
        label: "Описание за екранни четци (alt)",
        description:
          "Кратко описание на снимката за незрящи потребители. Ако остане празно, сайтът добавя автоматично описание.",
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

const branch =
  process.env.NEXT_PUBLIC_TINA_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.HEAD ||
  "main";

export default defineConfig({
  branch,
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,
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
    collections: [
      // 1. SiteSettings (singleton)
      {
        name: "siteSettings",
        label: "Настройки на сайта",
        path: "content/settings",
        format: "json",
        ui: {
          allowedActions: {
            create: false,
            delete: false,
          },
          filename: {
            readonly: true,
          },
        },
        fields: [
          {
            type: "string",
            name: "kindergartenName",
            label: "Пълно наименование на детската градина",
            required: true,
          },
          {
            type: "string",
            name: "shortName",
            label: "Кратко наименование",
            required: true,
          },
          {
            type: "string",
            name: "eik",
            label: "ЕИК (БУЛСТАТ)",
            required: true,
          },
          {
            type: "string",
            name: "municipality",
            label: "Община и район",
            required: true,
          },
          {
            type: "string",
            name: "workingHours",
            label: "Общо работно време",
            required: true,
          },
          {
            type: "string",
            name: "email",
            label: "Официална електронна поща",
            required: true,
          },
          {
            type: "string",
            name: "admissionsPortalUrl",
            label: "Портал за прием (ИСОДЗ)",
            required: true,
          },
          {
            type: "string",
            name: "caisEopUrl",
            label: "Адрес на Профил на купувача (ЦАИС ЕОП)",
            required: true,
          },
          {
            type: "object",
            name: "announcement",
            label: "Извънредно съобщение (банер в горната част)",
            description:
              "Включете при извънредни промени, срокове за прием, Ден на отворените врати или важни уведомления към родителите.",
            fields: [
              {
                type: "boolean",
                name: "active",
                label: "Показване на извънредното съобщение",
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
            ],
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
                required: true,
              },
              {
                type: "string",
                name: "phone",
                label: "Телефон (по избор)",
              },
            ],
          },
        ],
      },

      // 2. EventPost (Събития)
      {
        name: "event",
        label: "Събития",
        path: "content/events",
        format: "mdx",
        ui: {
          filename: {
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
            required: true,
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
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
            type: "boolean",
            name: "featured",
            label: "Акцент на началната страница",
          },
          {
            type: "image",
            name: "coverImage",
            label: "Водеща снимка",
            description: GDPR_PHOTO_CONSENT_NOTE,
            uploadDir: () => "events",
          },
          {
            type: "string",
            name: "coverAlt",
            label: "Описание на водещата снимка (alt)",
            description:
              "Кратко описание на снимката. Ако остане празно, ще се използва заглавието на събитието.",
          },
          createGalleryField("events", "Снимки към събитието"),
          {
            type: "rich-text",
            name: "body",
            label: "Текст на събитието",
            isBody: true,
          },
        ],
      },

      // 3. WeeklyMenu (Седмично меню)
      {
        name: "menu",
        label: "Седмично меню",
        path: "content/menus",
        format: "json",
        ui: {
          filename: {
            slugify: (values) => {
              const rawStart =
                typeof values?.weekStart === "string" ? values.weekStart : "";
              const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(rawStart.trim());
              if (dateMatch) {
                return dateMatch[1];
              }
              return slugifyDatedBg(undefined, "menyu");
            },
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
            description: "Напр. „07.12 – 11.12.2026“.",
            isTitle: true,
            required: true,
          },
          {
            type: "datetime",
            name: "weekStart",
            label: "Понеделник (начална дата)",
            description: "Използва се за име на документа (ГГГГ-ММ-ДД).",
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
            type: "boolean",
            name: "published",
            label: "Публикувано на сайта",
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
              itemProps: (item) => ({
                label: item?.dayLabel
                  ? `${item.dayLabel}${item.date ? ` (${item.date})` : ""}`
                  : "Ден от седмицата",
              }),
            },
            fields: [
              {
                type: "string",
                name: "dayKey",
                label: "Код на деня",
                options: dayKeyOptions,
                required: true,
              },
              {
                type: "string",
                name: "dayLabel",
                label: "Ден",
                required: true,
              },
              {
                type: "string",
                name: "shortLabel",
                label: "Съкращение",
                required: true,
              },
              {
                type: "string",
                name: "date",
                label: "Дата (напр. 07.12)",
                required: true,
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

      // 4. Document (Документи) — named `officialDocument` because `document`
      // is a reserved root field in TinaCMS's built-in GraphQL schema.
      {
        name: "officialDocument",
        label: "Документи",
        path: "content/documents",
        format: "json",
        ui: {
          filename: {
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
            label: "Кратко пояснение (по избор)",
            ui: { component: "textarea" },
          },
          {
            type: "image",
            name: "file",
            label: "PDF документ",
            description:
              "Качете официалния PDF документ. Качва се директно без преоразмеряване.",
            accept: "pdf",
            uploadDir: () => "documents",
          },
          {
            type: "string",
            name: "externalUrl",
            label: "Външен адрес (по избор)",
            description:
              "Напр. директен адрес към ЦАИС ЕОП (https://app.eop.bg/...) или портал на Столична община.",
          },
          {
            type: "boolean",
            name: "archived",
            label: "Архивиран документ",
            description:
              "Отметнете за по-стари отчети и стратегии. Архивираните документи остават достъпни чрез превключвателя „Архив“.",
          },
          {
            type: "string",
            name: "accessibilitySummary",
            label: "Текстово резюме за достъпност (по избор)",
            description:
              "Препоръчително за сканирани PDF документи, за да могат незрящи потребители да прочетат основното съдържание.",
            ui: { component: "textarea" },
          },
        ],
      },

      // 5. Project (Проекти)
      {
        name: "project",
        label: "Проекти",
        path: "content/projects",
        format: "mdx",
        ui: {
          filename: {
            slugify: (values) =>
              slugifyBg(
                typeof values?.shortTitle === "string" && values.shortTitle
                  ? values.shortTitle
                  : typeof values?.title === "string"
                    ? values.title
                    : "proekt"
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
            name: "shortTitle",
            label: "Кратко име (напр. „Силен старт“)",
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
          {
            type: "string",
            name: "coverAlt",
            label: "Описание на водещата снимка (alt)",
          },
          createGalleryField("projects", "Снимки към проекта"),
          {
            type: "rich-text",
            name: "body",
            label: "Подробна информация за проекта",
            isBody: true,
          },
        ],
      },

      // 6. ClassroomGroup (Групи)
      {
        name: "group",
        label: "Групи",
        path: "content/groups",
        format: "json",
        ui: {
          filename: {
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
            type: "string",
            name: "photoAlt",
            label: "Описание на снимката (alt)",
          },
          {
            type: "number",
            name: "order",
            label: "Подредба в списъка",
            description: "По-малкото число се показва по-напред.",
          },
        ],
      },

      // 7. GalleryAlbum (Албуми)
      {
        name: "album",
        label: "Албуми (Галерия)",
        path: "content/albums",
        format: "json",
        ui: {
          filename: {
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
          {
            type: "string",
            name: "coverAlt",
            label: "Описание на корицата (alt)",
          },
          {
            type: "object",
            name: "photos",
            label: "Снимки в албума",
            description: GDPR_PHOTO_CONSENT_NOTE,
            list: true,
            ui: {
              itemProps: (item) => ({
                label: item?.caption || item?.alt || "Снимка",
              }),
            },
            fields: [
              {
                type: "image",
                name: "src",
                label: "Снимка",
                description: GDPR_PHOTO_CONSENT_NOTE,
                uploadDir: () => "albums",
                required: true,
              },
              {
                type: "string",
                name: "alt",
                label: "Описание за екранни четци (alt)",
              },
              {
                type: "string",
                name: "caption",
                label: "Надпис под снимката",
                description: "Не изписвайте пълни имена на деца.",
              },
            ],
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
          allowedActions: {
            delete: false,
          },
          filename: {
            readonly: true,
          },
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
            type: "string",
            name: "section",
            label: "Раздел",
            options: [
              { value: "za-nas", label: "За нас" },
              { value: "za-roditelite", label: "За родителите" },
              { value: "transparency", label: "Прозрачност" },
              { value: "legal", label: "Правна информация" },
            ],
          },
          {
            type: "datetime",
            name: "updatedAt",
            label: "Дата на последна актуализация",
            ui: {
              dateFormat: "DD.MM.YYYY",
            },
          },
          {
            type: "string",
            name: "seoDescription",
            label: "Кратко описание за търсачки (SEO)",
            ui: { component: "textarea" },
          },
          {
            type: "rich-text",
            name: "body",
            label: "Съдържание на страницата",
            isBody: true,
          },
        ],
      },
    ],
  },
});
