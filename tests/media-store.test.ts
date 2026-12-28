import { describe, expect, it, vi } from "vitest";

vi.mock("next-tinacms-s3", () => ({
  TinaCloudS3MediaStore: class {
    accept = "";
  },
}));

import {
  assertUploadSize,
  calculateConstrainedDimensions,
  IlindencheR2MediaStore,
  isResizableRasterImage,
  MEDIA_ACCEPT,
  MAX_IMAGE_DIMENSION,
  preprocessRasterImage,
} from "../tina/media/ilindenche-r2-media-store";
import { MAX_DOCUMENT_MB, MAX_PHOTO_MB } from "../src/lib/upload-limits";

describe("IlindencheR2MediaStore — portrait & EXIF-strip safety", () => {
  it("constrains BOTH width and height (portrait 1200x2400 -> 800x1600)", () => {
    expect(MAX_IMAGE_DIMENSION).toBe(1600);

    // Portrait phone photo: height exceeds 1600px
    expect(calculateConstrainedDimensions(1200, 2400)).toEqual({
      width: 800,
      height: 1600,
    });

    // Landscape DSLR photo: width exceeds 1600px
    expect(calculateConstrainedDimensions(3200, 1600)).toEqual({
      width: 1600,
      height: 800,
    });

    // Small image stays untouched
    expect(calculateConstrainedDimensions(1024, 768)).toEqual({
      width: 1024,
      height: 768,
    });
  });

  it("detects raster images by BOTH MIME type AND file extension (case-insensitive)", () => {
    expect(
      isResizableRasterImage({ name: "photo.jpg", type: "image/jpeg" })
    ).toBe(true);
    // Drag-and-dropped files with empty MIME type MUST NOT bypass canvas EXIF stripping
    expect(isResizableRasterImage({ name: "IMG_4821.JPG", type: "" })).toBe(
      true
    );
    expect(isResizableRasterImage({ name: "child-art.JPEG", type: "" })).toBe(
      true
    );
    expect(isResizableRasterImage({ name: "banner.PNG", type: "" })).toBe(true);
    expect(isResizableRasterImage({ name: "cover.WebP", type: "" })).toBe(true);

    // PDFs and non-raster docs pass through untouched
    expect(
      isResizableRasterImage({ name: "menu.pdf", type: "application/pdf" })
    ).toBe(false);
    expect(isResizableRasterImage({ name: "menu.PDF", type: "" })).toBe(false);
    expect(isResizableRasterImage({ name: "logo.svg", type: "image/svg+xml" })).toBe(
      false
    );
  });

  it("accepts photos, PDF, Word and PowerPoint, listed only as MIME types", () => {
    // Tina passes each entry to react-dropzone as a MIME type; a ".pdf"
    // entry is skipped with a console warning.
    const entries = MEDIA_ACCEPT.split(",");
    for (const entry of entries) {
      expect(entry).toMatch(/^[a-z]+\/[a-z0-9.+-]+$/);
    }
    expect(entries).toEqual(
      expect.arrayContaining([
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ])
    );
    expect(new IlindencheR2MediaStore({} as never).accept).toBe(MEDIA_ACCEPT);
  });

  it("refuses a file over the size limit before asking for an upload address", async () => {
    const limit = MAX_DOCUMENT_MB * 1024 * 1024;
    const pdf = { name: "a.pdf", type: "application/pdf" };
    expect(() => assertUploadSize({ ...pdf, size: limit })).not.toThrow();
    const photo = { name: "a.webp", type: "image/webp" };
    const photoLimit = MAX_PHOTO_MB * 1024 * 1024;
    expect(() => assertUploadSize({ ...photo, size: photoLimit })).not.toThrow();
    expect(() => assertUploadSize({ ...photo, size: photoLimit + 1 })).toThrow(
      /твърде голям .*снимки до 5 MB/
    );

    const store = new IlindencheR2MediaStore({} as never);
    const fetchWithBasePath = vi.fn();
    Object.assign(store, { fetchWithBasePath });
    const file = new File([], "Отчет.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: limit + 1024 * 1024 });

    await expect(
      store.persist([{ directory: "documents", file }])
    ).rejects.toThrow(/„Отчет\.pdf“ е твърде голям \(21,0 MB\)/);
    expect(fetchWithBasePath).not.toHaveBeenCalled();
  });

  it("tells the server the size and shows its refusal", async () => {
    const store = new IlindencheR2MediaStore({} as never);
    const fetchWithBasePath = vi.fn(
      async () => new Response(JSON.stringify({ message: "Отказ." }), { status: 413 })
    );
    Object.assign(store, { fetchWithBasePath });
    const file = new File(["12345"], "Отчет.pdf", { type: "application/pdf" });

    await expect(
      store.persist([{ directory: "documents", file }])
    ).rejects.toThrow("Отказ.");
    const [address] = fetchWithBasePath.mock.calls[0] as unknown as [string];
    expect(new URL(address, "http://x").searchParams.get("size")).toBe("5");
  });

  it("throws a clear Bulgarian EXIF error instead of silently returning raw unstripped file", async () => {
    const fakePhoto = new File([new Uint8Array([0xff, 0xd8, 0xff])], "IMG.JPG", {
      type: "",
    });
    await expect(preprocessRasterImage(fakePhoto)).rejects.toThrow(
      /Неуспешна обработка на снимката за премахване на метаданни \(EXIF\)/
    );
  });
});
