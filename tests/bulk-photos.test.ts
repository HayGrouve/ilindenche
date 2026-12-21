import { describe, expect, it, vi } from "vitest";

vi.mock("next-tinacms-s3", () => ({
  TinaCloudS3MediaStore: class {
    accept = "";
  },
}));

import { slugifyBg } from "../src/lib/slugify-bg";
import {
  MAX_BULK_PHOTO_MB,
  sortPhotoFiles,
  summarizeUpload,
  toGalleryItem,
  uploadFailedMessage,
  uploadPhotos,
  type PhotoFile,
  type PhotoUploader,
} from "../tina/fields/bulk-photos/bulk-photo-upload";

const MB = 1024 * 1024;

function photo(name: string, type = "image/jpeg", size = 2 * MB): PhotoFile {
  return { name, type, size };
}

/** Stands in for the R2 media store: names files like it and hands out r2.dev URLs. */
function fakeStore(failOn: string[] = []) {
  const calls: { directory: string; file: PhotoFile }[][] = [];
  const store: PhotoUploader<PhotoFile> = {
    async persist(media) {
      calls.push(media);
      return media.map(({ directory, file }) => {
        if (failOn.includes(file.name)) {
          throw new Error("Неочаквана грешка при качване на файла в R2.");
        }
        const filename = `${slugifyBg(file.name.replace(/\.[^.]+$/, ""))}-ab12cd34.webp`;
        return {
          filename,
          src: `https://pub-0123abcd.r2.dev/${directory}/${filename}`,
        };
      });
    },
    parse: (media) => media.src,
  };
  return { store, calls };
}

describe("sortPhotoFiles", () => {
  it("keeps JPEG, PNG and WebP photos, also when the browser gives no type", () => {
    const files = [
      photo("a.jpg"),
      photo("b.PNG", ""),
      photo("c.webp", "image/webp"),
      photo("d.jpeg", ""),
    ];
    expect(sortPhotoFiles(files)).toEqual({ accepted: files, problems: [] });
  });

  it("refuses other formats and too large files with a Bulgarian reason", () => {
    const { accepted, problems } = sortPhotoFiles([
      photo("IMG_0001.HEIC", "image/heic"),
      photo("menu.pdf", "application/pdf"),
      photo("huge.jpg", "image/jpeg", (MAX_BULK_PHOTO_MB + 1) * MB),
      photo("ok.jpg"),
    ]);
    expect(accepted.map((f) => f.name)).toEqual(["ok.jpg"]);
    expect(problems.map((p) => p.fileName)).toEqual([
      "IMG_0001.HEIC",
      "menu.pdf",
      "huge.jpg",
    ]);
    expect(problems[0].message).toContain("JPEG, PNG или WebP");
    expect(problems[2].message).toContain("твърде голяма (41,0 MB)");
  });
});

describe("toGalleryItem", () => {
  it("stores the canonical media address, never r2.dev, and no caption", () => {
    expect(
      toGalleryItem({
        src: "https://pub-0123abcd.r2.dev/events/den-ab12.webp",
      })
    ).toEqual({ src: "https://media.ilindenche.net/events/den-ab12.webp" });
  });

  it("uses the store's parse like an image field and skips empty results", () => {
    expect(
      toGalleryItem({ src: "x" }, () => "https://pub-1.r2.dev/albums/y.webp")
    ).toEqual({ src: "https://media.ilindenche.net/albums/y.webp" });
    expect(toGalleryItem({})).toBeNull();
  });
});

describe("uploadPhotos", () => {
  it("uploads each photo into the gallery's folder, in order, reporting progress", async () => {
    const { store, calls } = fakeStore();
    const items: unknown[] = [];
    const progress: string[] = [];
    const result = await uploadPhotos({
      files: [photo("Ден 1.jpg"), photo("b.png", "image/png"), photo("c.webp")],
      directory: "events",
      uploader: store,
      onProgress: (current, total) => progress.push(`${current}/${total}`),
      onItem: (item) => items.push(item),
    });

    expect(calls).toHaveLength(3);
    expect(calls.every((call) => call.length === 1)).toBe(true);
    expect(calls.map((call) => call[0].directory)).toEqual([
      "events",
      "events",
      "events",
    ]);
    expect(progress).toEqual(["1/3", "2/3", "3/3"]);
    expect(items).toEqual([
      { src: "https://media.ilindenche.net/events/den-1-ab12cd34.webp" },
      { src: "https://media.ilindenche.net/events/b-ab12cd34.webp" },
      { src: "https://media.ilindenche.net/events/c-ab12cd34.webp" },
    ]);
    expect(result).toEqual({ added: 3, problems: [] });
  });

  it("keeps the photos that uploaded when others fail or are refused", async () => {
    const { store, calls } = fakeStore(["b.jpg"]);
    const items: unknown[] = [];
    const result = await uploadPhotos({
      files: [photo("a.jpg"), photo("b.jpg"), photo("c.gif", "image/gif"), photo("d.jpg")],
      directory: "albums",
      uploader: store,
      onItem: (item) => items.push(item),
    });

    expect(calls).toHaveLength(3);
    expect(items).toHaveLength(2);
    expect(result.added).toBe(2);
    expect(result.problems.map((p) => p.fileName)).toEqual(["c.gif", "b.jpg"]);
    expect(result.problems[1].message).toBe(
      "„b.jpg“ не беше качена. Неочаквана грешка при качване на файла в R2."
    );
    expect(summarizeUpload(result)).toBe(
      "Добавени са 2 снимки, 2 файла не бяха добавени. Запазете промените, за да се появят на сайта."
    );
  });
});

describe("messages", () => {
  it("explains a browser network error in Bulgarian", () => {
    expect(uploadFailedMessage("a.jpg", new TypeError("Failed to fetch"))).toBe(
      "„a.jpg“ не беше качена. Проверете интернет връзката и опитайте отново."
    );
  });

  it("summarises single and empty results", () => {
    expect(summarizeUpload({ added: 1, problems: [] })).toBe(
      "Добавена е 1 снимка. Запазете промените, за да се появят на сайта."
    );
    expect(
      summarizeUpload({
        added: 0,
        problems: [{ fileName: "a.gif", message: "x" }],
      })
    ).toBe("Снимката не беше добавена.");
  });
});
