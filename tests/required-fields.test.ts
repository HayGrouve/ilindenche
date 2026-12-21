import { describe, expect, it } from "vitest";
import {
  createRequiredValidate,
  describeMissingRequiredFields,
  findMissingRequiredFields,
  REQUIRED_FIELD_MESSAGE,
  withRequiredFieldUi,
  type FieldShape,
} from "../tina/fields/required-fields";
import { DOCUMENT_CONTENT_MESSAGE, hasDocumentContent } from "../tina/fields/document-content";

const HIDDEN = () => null;

const ALBUM_FIELDS: FieldShape[] = [
  { type: "string", name: "title", label: "Заглавие на албума", required: true },
  { type: "datetime", name: "date", label: "Дата", required: true },
  { type: "string", name: "description", label: "Кратко описание" },
  {
    type: "object",
    name: "photos",
    label: "Снимки в албума",
    list: true,
    fields: [
      { type: "image", name: "src", label: "Снимка", required: true },
      { type: "string", name: "caption", label: "Надпис" },
    ],
  },
];

describe("findMissingRequiredFields", () => {
  it("names every empty required field of a blank new form", () => {
    expect(findMissingRequiredFields(ALBUM_FIELDS, {})).toEqual([
      "Заглавие на албума",
      "Дата",
    ]);
    expect(findMissingRequiredFields(ALBUM_FIELDS, { title: "   ", date: "" })).toEqual([
      "Заглавие на албума",
      "Дата",
    ]);
  });

  it("passes a filled form and checks each list item by its number", () => {
    expect(
      findMissingRequiredFields(ALBUM_FIELDS, {
        title: "Пролет",
        date: "2026-03-20T10:00:00.000Z",
        photos: [{ src: "https://media.example.bg/a.webp" }, { caption: "Без снимка" }],
      })
    ).toEqual(["Снимки в албума (№ 2) › Снимка"]);
  });

  it("checks fields inside an object, numbers and yes/no fields", () => {
    const fields: FieldShape[] = [
      {
        type: "object",
        name: "director",
        label: "Ръководство",
        fields: [{ type: "string", name: "name", label: "Име и фамилия", required: true }],
      },
      { type: "number", name: "order", label: "Подредба", required: true },
      { type: "boolean", name: "active", label: "Активно", required: true },
      { type: "rich-text", name: "body", label: "Текст", required: true },
    ];
    expect(findMissingRequiredFields(fields, { order: 0, active: false })).toEqual([
      "Ръководство › Име и фамилия",
    ]);
    expect(findMissingRequiredFields(fields, { director: { name: "А" } })).toEqual([
      "Подредба",
      "Активно",
    ]);
  });

  it("reads labels without the required mark", () => {
    const marked = withRequiredFieldUi(ALBUM_FIELDS, () => false);
    expect(findMissingRequiredFields(marked, { date: "2026-03-20" })).toEqual([
      "Заглавие на албума",
    ]);
  });
});

describe("describeMissingRequiredFields", () => {
  it("says which fields to fill in, in Bulgarian", () => {
    expect(describeMissingRequiredFields([])).toBeUndefined();
    expect(describeMissingRequiredFields(["Заглавие"])).toBe(
      "Моля, попълнете задължителното поле „Заглавие“."
    );
    expect(describeMissingRequiredFields(["Заглавие", "Дата"])).toBe(
      "Моля, попълнете задължителните полета: „Заглавие“, „Дата“."
    );
  });
});

describe("withRequiredFieldUi", () => {
  it("adds „ *“ to visible required labels, also inside lists", () => {
    const [title, date, description, photos] = withRequiredFieldUi(ALBUM_FIELDS, () => false);
    expect(title.ui?.label).toBe("Заглавие на албума *");
    expect(date.ui?.label).toBe("Дата *");
    expect(description.ui?.label).toBeUndefined();
    expect(photos.fields?.[0].ui?.label).toBe("Снимка *");
    // The list label and sort options keep the plain label.
    expect(title.label).toBe("Заглавие на албума");
  });

  it("never shows a field error inside a list item, so she can still open the row", () => {
    const [title, , , photos] = withRequiredFieldUi(ALBUM_FIELDS, () => false);
    const insideList = photos.fields?.[0].ui?.validate as unknown as (...args: unknown[]) => unknown;
    // Tina would disable Save and refuse to open the row on any field error here.
    expect(insideList(undefined, {}, { modified: true, touched: true }, {})).toBeUndefined();
    expect(insideList("", {}, { modified: true }, {})).toBeUndefined();
    // Outside lists the Bulgarian message still shows once she has emptied a field.
    const outside = title.ui?.validate as unknown as (...args: unknown[]) => unknown;
    expect(outside("", {}, { modified: true }, {})).toBe(REQUIRED_FIELD_MESSAGE);
    // The Save check names the empty photo slot instead.
    expect(
      findMissingRequiredFields(ALBUM_FIELDS, { title: "А", date: "2026-01-01", photos: [{}] })
    ).toEqual(["Снимки в албума (№ 1) › Снимка"]);
  });

  it("neither marks nor blocks a field the collection fills in on Save", () => {
    const fields: FieldShape[] = [
      { type: "string", name: "weekLabel", label: "Период", required: true },
    ];
    const [weekLabel] = withRequiredFieldUi(
      fields,
      () => false,
      (field) => field.name === "weekLabel"
    );
    expect(weekLabel.ui?.label).toBeUndefined();
    const validate = weekLabel.ui?.validate as unknown as (...args: unknown[]) => unknown;
    expect(validate("", {}, { modified: true }, {})).toBeUndefined();
    // The Save check still names it if the collection did not fill it in.
    expect(findMissingRequiredFields([weekLabel], {})).toEqual(["Период"]);
  });

  it("leaves hidden fields alone", () => {
    const fields: FieldShape[] = [
      { type: "string", name: "eik", label: "ЕИК", required: true, ui: { component: HIDDEN } },
    ];
    const [eik] = withRequiredFieldUi(fields, (field) => field.ui?.component === HIDDEN);
    expect(eik).toBe(fields[0]);
  });

  it("keeps the field's own check for a filled value", () => {
    const fields: FieldShape[] = [
      {
        type: "string",
        name: "email",
        label: "Поща",
        required: true,
        ui: { validate: ((value: unknown) => (value === "x" ? "Невалиден адрес" : undefined)) as never },
      },
    ];
    const validate = withRequiredFieldUi(fields, () => false)[0].ui?.validate as unknown as (
      ...args: unknown[]
    ) => unknown;
    expect(validate("x", {}, {}, {})).toBe("Невалиден адрес");
    expect(validate("a@b.bg", {}, {}, {})).toBeUndefined();
  });
});

describe("createRequiredValidate", () => {
  const validate = createRequiredValidate();

  it("stays quiet on an untouched empty field (Save names it instead)", () => {
    expect(validate(undefined, {}, {}, {})).toBeUndefined();
    expect(validate("", {}, { modified: false, touched: false }, {})).toBeUndefined();
  });

  it("asks in Bulgarian once she has typed in the field and emptied it", () => {
    expect(validate("", {}, { modified: true }, {})).toBe(REQUIRED_FIELD_MESSAGE);
    expect(validate("  ", {}, { touched: true }, {})).toBe(REQUIRED_FIELD_MESSAGE);
    expect(validate("Текст", {}, { modified: true }, {})).toBeUndefined();
  });
});

describe("hasDocumentContent", () => {
  it("needs a PDF, an external address or a short explanation", () => {
    expect(hasDocumentContent({})).toBe(false);
    expect(hasDocumentContent({ description: "  " })).toBe(false);
    expect(hasDocumentContent({ description: "Състав на съвета" })).toBe(true);
    expect(hasDocumentContent({ file: "https://media.example.bg/a.pdf" })).toBe(true);
    expect(hasDocumentContent({ externalUrl: "https://app.eop.bg/" })).toBe(true);
    expect(DOCUMENT_CONTENT_MESSAGE).toContain("PDF");
  });
});
