/**
 * Logic behind „Добавете няколко снимки“: checks the chosen files, uploads
 * them one at a time through the media store and turns each upload into a
 * gallery item. Kept free of React so it can be tested with a fake store.
 */
import { toCanonicalMediaUrls } from "../../../src/lib/media-url";
import { isResizableRasterImage } from "../../media/ilindenche-r2-media-store";

/** What the file picker offers: the photo formats the media store can clean. */
export const BULK_PHOTO_ACCEPT =
  "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

/**
 * Largest original photo accepted. The media store shrinks every photo to
 * 1600 px before upload, so this only guards against files the browser may
 * fail to open (very large scans or panoramas).
 */
export const MAX_BULK_PHOTO_MB = 40;

export type PhotoFile = Pick<File, "name" | "size" | "type">;

export interface PhotoFileProblem {
  fileName: string;
  message: string;
  /** `notPhoto`: refused by its format, so it was never a photo for the gallery. */
  kind?: "notPhoto" | "tooBig" | "uploadFailed";
}

export interface GalleryPhotoItem {
  src: string;
}

/** The part of `cms.media` the upload needs. */
export interface PhotoUploader<F extends PhotoFile = File> {
  persist(
    media: { directory: string; file: F }[]
  ): Promise<{ src?: string; filename?: string }[]>;
  /** The store's own media → field value conversion, if it has one. */
  parse?: (media: { src?: string; filename?: string }) => unknown;
}

function formatMb(bytes: number): string {
  return (bytes / 1024 / 1024).toFixed(1).replace(".", ",");
}

const DOCUMENT_RE = /\.(pdf|docx?|xlsx?|pptx?|odt|ods|odp|rtf|txt|csv)$/i;
const OTHER_IMAGE_RE = /\.(heic|heif|gif|tiff?|bmp|avif|svg|raw|cr2|nef|dng)$/i;

/**
 * Why a file cannot be added as a photo, with advice that fits the file:
 * a document belongs in „Документи“, another photo format must be converted.
 */
export function wrongTypeMessage(
  fileName: string,
  type = ""
): string {
  const mime = type.toLowerCase();
  if (
    DOCUMENT_RE.test(fileName) ||
    mime === "application/pdf" ||
    mime.startsWith("application/vnd.") ||
    mime.startsWith("application/msword") ||
    mime.startsWith("text/")
  ) {
    return `„${fileName}“ не е снимка. Документи се качват в раздел „Документи“.`;
  }
  if (mime.startsWith("image/") || OTHER_IMAGE_RE.test(fileName)) {
    return `„${fileName}“ е снимка във формат, който сайтът не приема. Запишете я като JPEG, PNG или WebP и опитайте отново.`;
  }
  return `„${fileName}“ не е снимка. Тук се добавят само снимки във формат JPEG, PNG или WebP.`;
}

export function tooBigMessage(fileName: string, bytes: number): string {
  return `„${fileName}“ е твърде голяма (${formatMb(bytes)} MB). Изберете снимка до ${MAX_BULK_PHOTO_MB} MB.`;
}

/**
 * A fixed Bulgarian sentence for a failed upload. The store's own message
 * (which can carry English from the server, e.g. "Access Denied") only goes
 * to the console.
 */
export function uploadFailedMessage(fileName: string, error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/твърде голям/i.test(raw)) {
    return `„${fileName}“ е твърде голяма дори след смаляване. Изберете по-малка снимка.`;
  }
  if (/unauthori[sz]ed|access ?denied|forbidden|\b40[13]\b|expired/i.test(raw)) {
    return `„${fileName}“ не беше качена. Нямате права да качвате файлове или сесията Ви е изтекла. Влезте отново в редактора и опитайте пак.`;
  }
  if (/Поддържат се само снимки|Unsupported file type/i.test(raw)) {
    return wrongTypeMessage(fileName, "image/");
  }
  if (/EXIF|обработка/i.test(raw)) {
    return `„${fileName}“ не можа да бъде обработена. Опитайте с друга снимка.`;
  }
  return `„${fileName}“ не беше качена. Проверете интернет връзката и опитайте отново.`;
}

/** Splits the chosen files into photos to upload and files to refuse. */
export function sortPhotoFiles<F extends PhotoFile>(
  files: readonly F[]
): { accepted: F[]; problems: PhotoFileProblem[] } {
  const accepted: F[] = [];
  const problems: PhotoFileProblem[] = [];
  for (const file of files) {
    if (!isResizableRasterImage(file)) {
      problems.push({
        fileName: file.name,
        message: wrongTypeMessage(file.name, file.type),
        kind: "notPhoto",
      });
    } else if (file.size > MAX_BULK_PHOTO_MB * 1024 * 1024) {
      problems.push({
        fileName: file.name,
        message: tooBigMessage(file.name, file.size),
        kind: "tooBig",
      });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, problems };
}

/**
 * Builds the gallery item for an uploaded photo the same way an image field
 * does (the store's `parse`, else `src`), then stores the canonical
 * `https://media.ilindenche.net/...` address, never the temporary r2.dev one.
 * Only `src` is set: the caption stays empty, like a photo added one by one.
 */
export function toGalleryItem(
  media: { src?: string; filename?: string },
  parse?: PhotoUploader["parse"]
): GalleryPhotoItem | null {
  const parsed = parse ? parse(media) : media.src;
  const value = typeof parsed === "string" ? parsed : media.src;
  if (!value) return null;
  return { src: toCanonicalMediaUrls(value) };
}

export interface BulkUploadResult {
  added: number;
  problems: PhotoFileProblem[];
}

/**
 * Uploads the photos one at a time into `directory`, so one failure never
 * loses the others. Each uploaded photo is handed to `onItem` right away.
 */
export async function uploadPhotos<F extends PhotoFile>({
  files,
  directory,
  uploader,
  onProgress,
  onItem,
}: {
  files: readonly F[];
  directory: string;
  uploader: PhotoUploader<F>;
  onProgress?: (current: number, total: number) => void;
  onItem: (item: GalleryPhotoItem) => void;
}): Promise<BulkUploadResult> {
  const { accepted, problems } = sortPhotoFiles(files);
  let added = 0;
  for (const [index, file] of accepted.entries()) {
    onProgress?.(index + 1, accepted.length);
    try {
      const [media] = await uploader.persist([{ directory, file }]);
      const item = media ? toGalleryItem(media, uploader.parse) : null;
      if (!item) throw new Error("Empty upload result");
      onItem(item);
      added += 1;
    } catch (error) {
      console.error(`[bulk-photos] „${file.name}“ was not uploaded:`, error);
      problems.push({
        fileName: file.name,
        message: uploadFailedMessage(file.name, error),
        kind: "uploadFailed",
      });
    }
  }
  return { added, problems };
}

/** „1 снимка“, „2 снимки“. */
export function photoCount(count: number): string {
  return count === 1 ? "1 снимка" : `${count} снимки`;
}

/** The message shown once the upload is over. */
export function summarizeUpload(result: BulkUploadResult): string {
  const failed = result.problems.length;
  if (result.added === 0) {
    // „снимка“ only when a photo was among the files (a lone PDF is a „файл“).
    const noPhotos = result.problems.every((p) => p.kind === "notPhoto");
    if (noPhotos) {
      return failed === 1
        ? "Файлът не беше добавен."
        : "Нито един от файловете не беше добавен.";
    }
    return failed === 1
      ? "Снимката не беше добавена."
      : "Нито една снимка не беше добавена.";
  }
  const added =
    result.added === 1
      ? "Добавена е 1 снимка"
      : `Добавени са ${photoCount(result.added)}`;
  const notSaved = "Запазете промените, за да се появят на сайта.";
  return failed === 0
    ? `${added}. ${notSaved}`
    : `${added}, ${failed === 1 ? "1 файл не беше добавен" : `${failed} файла не бяха добавени`}. ${notSaved}`;
}

/** The text shown while photos are still uploading and she drops or clicks again. */
export const WAIT_FOR_UPLOAD_MESSAGE = "Изчакайте да завърши качването.";

/**
 * An upload started while the form is being saved: Tina resets the form to
 * the saved values afterwards, so the new photos would be dropped.
 */
export const WAIT_FOR_SAVE_MESSAGE =
  "Изчакайте да завърши запазването и добавете снимките отново.";

/** Save refused while photos are still uploading into the form. */
export const SAVE_DURING_UPLOAD_MESSAGE =
  "Снимките още се качват. Изчакайте да завърши качването и запазете отново.";

function fileNameFromSrc(src: unknown): string {
  if (typeof src !== "string" || !src) return "";
  const last = src.split(/[?#]/)[0].split("/").pop() ?? "";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/**
 * The name of a photo in the gallery list: its caption, else „Снимка 3 ·
 * file-name.webp“, so photos without captions can still be told apart.
 */
export function galleryItemLabel(item: unknown, index: number): string {
  const record =
    item && typeof item === "object" ? (item as Record<string, unknown>) : {};
  const caption =
    typeof record.caption === "string" ? record.caption.trim() : "";
  if (caption) return caption;
  const number = index >= 0 ? `Снимка ${index + 1}` : "Снимка";
  const fileName = fileNameFromSrc(record.src);
  return fileName ? `${number} · ${fileName}` : number;
}

export type BulkUploadState =
  | { status: "idle"; notice?: string }
  | { status: "uploading"; current: number; total: number; notice?: string }
  | { status: "done"; result: BulkUploadResult; notice?: string };

const IDLE: BulkUploadState = { status: "idle" };

/**
 * Upload progress and results per gallery (form + field), kept outside the
 * React component: opening a photo mid-upload unmounts the list, and on
 * return it must show the same progress and refuse a second upload.
 */
/** How long „Изчакайте да завърши качването.“ stays visible. */
export const WAIT_NOTICE_MS = 4000;

export function createBulkUploadRegistry() {
  const states = new Map<string, BulkUploadState>();
  const listeners = new Set<() => void>();
  const noticeTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const set = (key: string, state: BulkUploadState) => {
    states.set(key, state);
    listeners.forEach((listener) => listener());
  };

  /** Shows a short notice by the button for this gallery. */
  const showNotice = (key: string, notice: string): void => {
    set(key, { ...(states.get(key) ?? IDLE), notice });
    // One timer per gallery: a new click or drop restarts it.
    clearTimeout(noticeTimers.get(key));
    noticeTimers.set(
      key,
      setTimeout(() => {
        noticeTimers.delete(key);
        const latest = states.get(key);
        if (latest?.notice) set(key, { ...latest, notice: undefined });
      }, WAIT_NOTICE_MS)
    );
  };

  /** While this gallery is uploading, asks her to wait and returns true. */
  const remindToWait = (key: string): boolean => {
    if (states.get(key)?.status !== "uploading") return false;
    showNotice(key, WAIT_FOR_UPLOAD_MESSAGE);
    return true;
  };

  /** Forgets the summary once the form is saved or reset. */
  const clearSummary = (key: string): void => {
    if (states.get(key)?.status === "done") set(key, IDLE);
  };

  return {
    get(key: string): BulkUploadState {
      return states.get(key) ?? IDLE;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    showNotice,
    remindToWait,
    clearSummary,
    /** True while any gallery whose key starts with `prefix` is uploading. */
    isUploading(prefix: string): boolean {
      for (const [key, state] of states) {
        if (key.startsWith(prefix) && state.status === "uploading") return true;
      }
      return false;
    },
    /** Forgets the summaries of every gallery whose key starts with `prefix`. */
    clearSummaries(prefix: string): void {
      for (const key of [...states.keys()]) {
        if (key.startsWith(prefix)) clearSummary(key);
      }
    },
    /**
     * Checks the files, then uploads the accepted ones. Returns false (and
     * asks her to wait) while an upload for this gallery is still running.
     */
    async run<F extends PhotoFile>(
      key: string,
      files: readonly F[],
      options: {
        directory: string;
        uploader: PhotoUploader<F>;
        onItem: (item: GalleryPhotoItem) => void;
      }
    ): Promise<boolean> {
      if (remindToWait(key) || files.length === 0) return false;
      const { accepted, problems } = sortPhotoFiles(files);
      let result: BulkUploadResult = { added: 0, problems: [] };
      if (accepted.length > 0) {
        set(key, { status: "uploading", current: 1, total: accepted.length });
        try {
          result = await uploadPhotos({
            ...options,
            files: accepted,
            onProgress: (index, total) => {
              const state = states.get(key);
              set(key, {
                status: "uploading",
                current: index,
                total,
                notice: state?.notice,
              });
            },
          });
        } catch (error) {
          console.error("[bulk-photos] upload stopped:", error);
        }
      }
      clearTimeout(noticeTimers.get(key));
      noticeTimers.delete(key);
      set(key, {
        status: "done",
        result: {
          added: result.added,
          problems: [...problems, ...result.problems],
        },
      });
      return true;
    },
  };
}

export type BulkUploadRegistry = ReturnType<typeof createBulkUploadRegistry>;
