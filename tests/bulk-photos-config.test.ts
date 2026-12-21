/**
 * Every gallery (a list of photos with an image `src`) in the CMS must offer
 * „Добавете няколко снимки“ and upload into the same folder as its single
 * photo field. Reads the real tina/config.ts with Tina's browser bundle mocked.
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
import { BULK_PHOTO_UPLOAD_FOLDER } from "../tina/fields/bulk-photos/BulkPhotoGalleryField";

interface FieldLike {
  name: string;
  type: string;
  list?: boolean;
  fields?: FieldLike[];
  uploadDir?: () => string;
  ui?: { component?: unknown };
}

function findGalleries(fields: FieldLike[], path: string): { path: string; field: FieldLike }[] {
  return fields.flatMap((field) => {
    const here = `${path}.${field.name}`;
    const nested = field.fields ? findGalleries(field.fields, here) : [];
    const isGallery =
      field.type === "object" &&
      field.list === true &&
      (field.fields ?? []).some((sub) => sub.type === "image" && sub.name === "src");
    return isGallery ? [{ path: here, field }, ...nested] : nested;
  });
}

describe("bulk photo upload in tina/config.ts", () => {
  const collections = (
    config as unknown as { schema: { collections: { name: string; fields: FieldLike[] }[] } }
  ).schema.collections;
  const galleries = collections.flatMap((collection) =>
    findGalleries(collection.fields, collection.name)
  );

  it("finds the galleries of events, albums, projects and pages", () => {
    expect(galleries.map((g) => g.path)).toEqual(
      expect.arrayContaining([
        "event.gallery",
        "album.photos",
        "project.gallery",
        "page.gallery",
      ])
    );
  });

  it.each(galleries.map((g) => [g.path, g.field] as const))(
    "%s has the bulk upload list, uploading into the photo field's folder",
    (_path, field) => {
      const component = field.ui?.component as Record<symbol, unknown> | undefined;
      expect(typeof component).toBe("function");
      const src = field.fields?.find((sub) => sub.name === "src");
      expect(component?.[BULK_PHOTO_UPLOAD_FOLDER]).toBe(src?.uploadDir?.());
    }
  );
});
