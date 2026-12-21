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

export function wrongTypeMessage(fileName: string): string {
  return `„${fileName}“ не е снимка във формат JPEG, PNG или WebP. Запишете я в един от тези формати и опитайте отново.`;
}

export function tooBigMessage(fileName: string, bytes: number): string {
  return `„${fileName}“ е твърде голяма (${formatMb(bytes)} MB). Изберете снимка до ${MAX_BULK_PHOTO_MB} MB.`;
}

const CYRILLIC_RE = /[\u0400-\u04FF]/;

/**
 * Bulgarian text for a failed upload. The media store already throws
 * Bulgarian messages; anything else (e.g. the browser's "Failed to fetch")
 * becomes a plain explanation.
 */
export function uploadFailedMessage(fileName: string, error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const detail = CYRILLIC_RE.test(raw)
    ? raw.trim()
    : "Проверете интернет връзката и опитайте отново.";
  return `„${fileName}“ не беше качена. ${detail}`;
}

/** Splits the chosen files into photos to upload and files to refuse. */
export function sortPhotoFiles<F extends PhotoFile>(
  files: readonly F[]
): { accepted: F[]; problems: PhotoFileProblem[] } {
  const accepted: F[] = [];
  const problems: PhotoFileProblem[] = [];
  for (const file of files) {
    if (!isResizableRasterImage(file)) {
      problems.push({ fileName: file.name, message: wrongTypeMessage(file.name) });
    } else if (file.size > MAX_BULK_PHOTO_MB * 1024 * 1024) {
      problems.push({
        fileName: file.name,
        message: tooBigMessage(file.name, file.size),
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
      problems.push({
        fileName: file.name,
        message: uploadFailedMessage(file.name, error),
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
