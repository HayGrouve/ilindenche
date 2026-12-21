/**
 * Save in the CMS names every problem of an entry in one message, so she
 * fixes them all at once instead of meeting them one Save after another.
 * Calls the real `beforeSubmit` from tina/config.ts.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("tinacms", () => ({
  defineConfig: (config: unknown) => config,
  wrapFieldsWithMeta: (component: unknown) => component,
  Button: () => null,
  GroupListField: () => null,
  useCMS: () => null,
}));
vi.mock("next-tinacms-s3", () => ({ TinaCloudS3MediaStore: class {} }));

import config from "../tina/config";
import { EMPTY_MENU_MESSAGE } from "../tina/fields/save-checks";

interface CollectionLike {
  name: string;
  ui: {
    beforeSubmit: (args: unknown) => Promise<unknown>;
    allowedActions?: { create?: boolean };
    filename?: { slugify?: (values: Record<string, unknown>) => string };
  };
}

const collections = (config as unknown as { schema: { collections: CollectionLike[] } })
  .schema.collections;

const OLD_PDF_KG = "https://media.ilindenche.net/menus/2026-12-07-kg.pdf";
const OLD_PDF_NURSERY = "https://media.ilindenche.net/menus/2026-12-07-yasla.pdf";

function saveNewMenu(values: Record<string, unknown>) {
  const error = vi.fn();
  const edges = [
    {
      node: {
        weekStart: "2026-12-07T00:00:00.000Z",
        pdfKindergarten: OLD_PDF_KG,
        pdfNursery: OLD_PDF_NURSERY,
        _sys: { filename: "2026-12-07" },
      },
    },
    { node: { weekStart: "2026-12-14T00:00:00.000Z", _sys: { filename: "2026-12-14" } } },
  ];
  const menu = collections.find((collection) => collection.name === "menu")!;
  const result = menu.ui.beforeSubmit({
    values,
    cms: {
      alerts: { error },
      api: { tina: { request: async () => ({ menuConnection: { edges } }) } },
    },
    form: { crudType: "create", path: "content/menus/nov.json", initialValues: {} },
  });
  return { result, error };
}

describe("a refused menu", () => {
  it("names the taken week and the empty menu together", async () => {
    const { result, error } = saveNewMenu({ weekStart: "2026-12-14T10:00:00.000Z" });
    await expect(result).rejects.toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
    const message = String(error.mock.calls[0][0]);
    expect(message).toContain("За седмица 14.12 – 18.12.2026 вече има меню");
    expect(message).toContain(EMPTY_MENU_MESSAGE);
  });

  it("names the taken week and both stale PDFs together", async () => {
    const { result, error } = saveNewMenu({
      weekStart: "2026-12-14T10:00:00.000Z",
      pdfKindergarten: OLD_PDF_KG,
      pdfNursery: OLD_PDF_NURSERY,
    });
    await expect(result).rejects.toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
    const message = String(error.mock.calls[0][0]);
    expect(message).toContain("вече има меню");
    expect(message).toContain("PDF документът за Детска градина");
    expect(message).toContain("PDF документът за Ясла");
  });

  it("names an empty required day date with the other problems", async () => {
    const { result, error } = saveNewMenu({
      weekStart: "2026-12-14T10:00:00.000Z",
      days: [{ dayKey: "mon", date: "" }],
    });
    await expect(result).rejects.toBeUndefined();
    const message = String(error.mock.calls[0][0]);
    expect(message).toContain("(№ 1) › Дата");
    expect(message).toContain("вече има меню");
    expect(message).toContain(EMPTY_MENU_MESSAGE);
  });

  it("saves a new week with its own menu", async () => {
    const { result, error } = saveNewMenu({
      weekStart: "2026-12-21T10:00:00.000Z",
      pdfKindergarten: "https://media.ilindenche.net/menus/2026-12-21-kg.pdf",
    });
    await expect(result).resolves.toMatchObject({ filename: "2026-12-21" });
    expect(error).not.toHaveBeenCalled();
  });
});

describe("a blank new form", () => {
  // Tina greys out Save without a word while the file name is empty, so every
  // collection with a list of entries names the file before she types.
  it("has a file name, so Save can say which field is missing", () => {
    const withList = collections.filter(
      (collection) => !["announcement", "siteSettings"].includes(collection.name)
    );
    expect(withList.map((collection) => collection.name)).toContain("page");
    for (const collection of withList) {
      expect(collection.ui.filename?.slugify?.({}), collection.name).toBeTruthy();
    }
  });

  it("names the page title on Save", async () => {
    const page = collections.find((collection) => collection.name === "page")!;
    const error = vi.fn();
    await expect(
      page.ui.beforeSubmit({
        values: { filename: "stranitsa" },
        cms: { alerts: { error } },
        form: { crudType: "create", path: "content/pages/stranitsa.mdx", initialValues: {} },
      })
    ).rejects.toBeUndefined();
    expect(String(error.mock.calls[0][0])).toContain("„Заглавие на страницата“");
  });
});
