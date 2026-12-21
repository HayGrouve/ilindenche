import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-tinacms-s3", () => ({
  TinaCloudS3MediaStore: class {
    accept = "";
  },
}));

import { slugifyBg } from "../src/lib/slugify-bg";
import {
  createBulkUploadRegistry,
  galleryItemLabel,
  MAX_BULK_PHOTO_MB,
  WAIT_FOR_SAVE_MESSAGE,
  WAIT_FOR_UPLOAD_MESSAGE,
  WAIT_NOTICE_MS,
  wrongTypeMessage,
  sortPhotoFiles,
  summarizeUpload,
  toGalleryItem,
  uploadFailedMessage,
  uploadPhotos,
  type PhotoFile,
  type PhotoUploader,
} from "../tina/fields/bulk-photos/bulk-photo-upload";

const MB = 1024 * 1024;

beforeEach(() => {
  // Failed uploads are logged for debugging; keep the test output clean.
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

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
      "„b.jpg“ не беше качена. Проверете интернет връзката и опитайте отново."
    );
    expect(console.error).toHaveBeenCalled();
    expect(summarizeUpload(result)).toBe(
      "Добавени са 2 снимки, 2 файла не бяха добавени. Запазете промените, за да се появят на сайта."
    );
  });
});

describe("messages", () => {
  it("turns every upload error into a fixed Bulgarian sentence, never the raw text", () => {
    const generic =
      "„a.jpg“ не беше качена. Проверете интернет връзката и опитайте отново.";
    expect(uploadFailedMessage("a.jpg", new TypeError("Failed to fetch"))).toBe(generic);
    const noRights =
      "„a.jpg“ не беше качена. Нямате права да качвате файлове или сесията Ви е изтекла. Влезте отново в редактора и опитайте пак.";
    expect(
      uploadFailedMessage("a.jpg", new Error("Грешка при качване: 'Access Denied'"))
    ).toBe(noRights);
    expect(
      uploadFailedMessage("a.jpg", new Error("sorry this user is unauthorized"))
    ).toBe(noRights);
    expect(uploadFailedMessage("a.jpg", new Error("Request failed: 403"))).toBe(noRights);
    expect(uploadFailedMessage("a.jpg", "boom")).toBe(generic);
    expect(
      uploadFailedMessage(
        "a.jpg",
        new Error("Неуспешна обработка на снимката за премахване на метаданни (EXIF).")
      )
    ).toBe("„a.jpg“ не можа да бъде обработена. Опитайте с друга снимка.");
    expect(
      uploadFailedMessage("a.jpg", new Error("Файлът „a.jpg“ е твърде голям (25 MB)."))
    ).toContain("твърде голяма дори след смаляване");
    expect(
      uploadFailedMessage("a.tif", new Error("Поддържат се само снимки във формат JPEG"))
    ).toContain("JPEG, PNG или WebP");
  });

  it("summarises single and empty results", () => {
    expect(summarizeUpload({ added: 1, problems: [] })).toBe(
      "Добавена е 1 снимка. Запазете промените, за да се появят на сайта."
    );
    expect(
      summarizeUpload({
        added: 0,
        problems: [{ fileName: "a.jpg", message: "x", kind: "uploadFailed" }],
      })
    ).toBe("Снимката не беше добавена.");
    // No photo among the files (e.g. a lone PDF): a „файл“, not a „снимка“.
    expect(
      summarizeUpload({
        added: 0,
        problems: [{ fileName: "menu.pdf", message: "x", kind: "notPhoto" }],
      })
    ).toBe("Файлът не беше добавен.");
    expect(
      summarizeUpload({
        added: 0,
        problems: [
          { fileName: "a.pdf", message: "x", kind: "notPhoto" },
          { fileName: "b.docx", message: "x", kind: "notPhoto" },
        ],
      })
    ).toBe("Нито един от файловете не беше добавен.");
  });
});

describe("wrongTypeMessage", () => {
  it("sends documents to „Документи“ and asks to convert other photo formats", () => {
    expect(wrongTypeMessage("menu.pdf", "application/pdf")).toBe(
      "„menu.pdf“ не е снимка. Документи се качват в раздел „Документи“."
    );
    expect(wrongTypeMessage("Заповед.DOCX", "")).toContain("раздел „Документи“");
    expect(wrongTypeMessage("IMG_1.HEIC", "image/heic")).toBe(
      "„IMG_1.HEIC“ е снимка във формат, който сайтът не приема. Запишете я като JPEG, PNG или WebP и опитайте отново."
    );
    expect(wrongTypeMessage("scan.tif", "")).toContain("Запишете я като JPEG");
    expect(wrongTypeMessage("video.mp4", "video/mp4")).toBe(
      "„video.mp4“ не е снимка. Тук се добавят само снимки във формат JPEG, PNG или WebP."
    );
  });
});

describe("galleryItemLabel", () => {
  it("uses the caption, else the photo's number and file name", () => {
    expect(galleryItemLabel({ src: "x.jpg", caption: "  Пролет " }, 0)).toBe("Пролет");
    expect(
      galleryItemLabel(
        { src: "https://media.ilindenche.net/events/%D0%B4%D0%B5%D0%BD-ab12.webp" },
        2
      )
    ).toBe("Снимка 3 · ден-ab12.webp");
    expect(galleryItemLabel({}, 4)).toBe("Снимка 5");
    expect(galleryItemLabel(undefined, -1)).toBe("Снимка");
  });
});

describe("upload registry (state outside the list component)", () => {
  function deferredStore() {
    const pending: (() => void)[] = [];
    const store: PhotoUploader<PhotoFile> = {
      persist: (media) =>
        new Promise((resolve) => {
          pending.push(() =>
            resolve(
              media.map(({ directory, file }) => ({
                src: `https://pub-1.r2.dev/${directory}/${file.name}`,
              }))
            )
          );
        }),
    };
    const flush = async () => {
      while (pending.length === 0) await Promise.resolve();
      pending.shift()?.();
      await Promise.resolve();
    };
    return { store, flush };
  }

  it("counts only accepted photos from the start and keeps progress for a remount", async () => {
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const items: unknown[] = [];
    const run = registry.run(
      "form-a::gallery",
      [photo("a.jpg"), photo("b.gif", "image/gif"), photo("c.png", "image/png")],
      { directory: "events", uploader: store, onItem: (item) => items.push(item) }
    );

    expect(registry.get("form-a::gallery")).toEqual({
      status: "uploading",
      current: 1,
      total: 2,
    });
    // Another gallery (or another form) is not affected.
    expect(registry.get("form-b::gallery")).toEqual({ status: "idle" });

    await flush();
    expect(registry.get("form-a::gallery")).toMatchObject({ current: 2, total: 2 });
    await flush();
    await run;

    const done = registry.get("form-a::gallery");
    expect(done.status).toBe("done");
    if (done.status !== "done") return;
    expect(done.result.added).toBe(2);
    expect(done.result.problems.map((p) => p.fileName)).toEqual(["b.gif"]);
    expect(items).toEqual([
      { src: "https://media.ilindenche.net/events/a.jpg" },
      { src: "https://media.ilindenche.net/events/c.png" },
    ]);
  });

  it("refuses a second upload while one runs and asks her to wait", async () => {
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const listener = vi.fn();
    registry.subscribe(listener);
    const first = registry.run("f::gallery", [photo("a.jpg")], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    });

    const second = await registry.run("f::gallery", [photo("b.jpg")], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    });
    expect(second).toBe(false);
    expect(registry.remindToWait("f::gallery")).toBe(true);
    expect(registry.get("f::gallery")).toMatchObject({
      status: "uploading",
      notice: WAIT_FOR_UPLOAD_MESSAGE,
    });
    expect(listener).toHaveBeenCalled();

    await flush();
    await first;
    expect(registry.remindToWait("f::gallery")).toBe(false);
    await expect(registry.run("f::gallery", [], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    })).resolves.toBe(false);
    const done = registry.get("f::gallery");
    expect(done.status === "done" && done.result.added).toBe(1);
    expect(done.notice).toBeUndefined();
  });

  it("tells which form still has photos uploading, so its save can wait", async () => {
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const run = registry.run("form-1::photos", [photo("a.jpg")], {
      directory: "albums",
      uploader: store,
      onItem: () => undefined,
    });

    expect(registry.isUploading("form-1::")).toBe(true);
    expect(registry.isUploading("form-2::")).toBe(false);

    await flush();
    await run;
    expect(registry.isUploading("form-1::")).toBe(false);
  });

  it("shows a notice by an idle gallery and hides it after a while", () => {
    vi.useFakeTimers();
    try {
      const registry = createBulkUploadRegistry();
      registry.showNotice("f::photos", WAIT_FOR_SAVE_MESSAGE);
      expect(registry.get("f::photos")).toEqual({
        status: "idle",
        notice: WAIT_FOR_SAVE_MESSAGE,
      });
      vi.advanceTimersByTime(WAIT_NOTICE_MS);
      expect(registry.get("f::photos").notice).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports dropped files that are not photos without uploading anything", async () => {
    const registry = createBulkUploadRegistry();
    const persist = vi.fn();
    await registry.run(
      "f::photos",
      [photo("menu.pdf", "application/pdf"), photo("IMG_1.HEIC", "image/heic")],
      { directory: "albums", uploader: { persist }, onItem: () => undefined }
    );
    expect(persist).not.toHaveBeenCalled();
    const done = registry.get("f::photos");
    expect(done.status === "done" && done.result).toMatchObject({ added: 0 });
    expect(
      done.status === "done" && done.result.problems.map((p) => p.fileName)
    ).toEqual(["menu.pdf", "IMG_1.HEIC"]);
  });

  it("restarts one wait timer per gallery instead of stacking timers", async () => {
    vi.useFakeTimers();
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const run = registry.run("f::gallery", [photo("a.jpg")], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    });
    registry.remindToWait("f::gallery");
    vi.advanceTimersByTime(WAIT_NOTICE_MS - 1000);
    registry.remindToWait("f::gallery");
    expect(vi.getTimerCount()).toBe(1);
    // The first timer would have fired here; the restarted one has not.
    vi.advanceTimersByTime(1500);
    expect(registry.get("f::gallery").notice).toBe(WAIT_FOR_UPLOAD_MESSAGE);
    vi.advanceTimersByTime(WAIT_NOTICE_MS);
    expect(registry.get("f::gallery").notice).toBeUndefined();
    await flush();
    await run;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("drops the wait timer when the upload ends", async () => {
    vi.useFakeTimers();
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const run = registry.run("f::gallery", [photo("a.jpg")], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    });
    registry.remindToWait("f::gallery");
    await flush();
    await run;
    expect(vi.getTimerCount()).toBe(0);
    expect(registry.get("f::gallery").notice).toBeUndefined();
  });

  it("hides the wait message after a few seconds", async () => {
    vi.useFakeTimers();
    const registry = createBulkUploadRegistry();
    const { store, flush } = deferredStore();
    const run = registry.run("f::gallery", [photo("a.jpg")], {
      directory: "events",
      uploader: store,
      onItem: () => undefined,
    });
    registry.remindToWait("f::gallery");
    expect(registry.get("f::gallery").notice).toBe(WAIT_FOR_UPLOAD_MESSAGE);
    vi.advanceTimersByTime(WAIT_NOTICE_MS);
    expect(registry.get("f::gallery")).toMatchObject({ status: "uploading" });
    expect(registry.get("f::gallery").notice).toBeUndefined();
    await flush();
    await run;
  });

  it("clears failure-only summaries of one form, not of other forms", async () => {
    const registry = createBulkUploadRegistry();
    for (const key of ["form-1::gallery", "form-1::photos", "form-2::gallery"]) {
      await registry.run(key, [photo("a.gif", "image/gif")], {
        directory: "events",
        uploader: { persist: vi.fn() },
        onItem: () => undefined,
      });
    }
    registry.clearSummaries("form-1::");
    expect(registry.get("form-1::gallery")).toEqual({ status: "idle" });
    expect(registry.get("form-1::photos")).toEqual({ status: "idle" });
    expect(registry.get("form-2::gallery").status).toBe("done");
  });

  it("clears the summary once the form is saved or reset", async () => {
    const registry = createBulkUploadRegistry();
    await registry.run("f::gallery", [photo("a.jpg")], {
      directory: "events",
      uploader: fakeStore().store,
      onItem: () => undefined,
    });
    expect(registry.get("f::gallery").status).toBe("done");
    registry.clearSummary("f::gallery");
    expect(registry.get("f::gallery")).toEqual({ status: "idle" });
  });
});
