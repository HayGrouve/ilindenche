import { TinaCloudS3MediaStore } from "next-tinacms-s3";
import type { Client, Media, MediaUploadOptions } from "tinacms";
import { slugifyBg } from "../../src/lib/slugify-bg";

export const MAX_IMAGE_DIMENSION = 1600;
/** Leaves room for long scans (the largest one so far is about 16 MB). */
export const MAX_UPLOAD_MB = 20;
const WEBP_QUALITY = 0.84;
const JPEG_QUALITY = 0.85;

const EXIF_STRIP_ERROR_MESSAGE =
  "Неуспешна обработка на снимката за премахване на метаданни (EXIF). Моля, опитайте отново с друг файл.";

const RASTER_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const RASTER_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

/**
 * What the media manager lets her upload: photos, PDFs, and Word and
 * PowerPoint files. Tina hands every entry to the file picker as a MIME
 * type, so file extensions (`.pdf`) here only cause console warnings.
 */
export const MEDIA_ACCEPT = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
].join(",");

const S3_ERROR_RE = /<Error>.*<Code>(.+)<\/Code>.*<Message>(.+)<\/Message>.*/;

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => typeof v === "string")
  );
}

function splitFilename(filename: string): { stem: string; ext: string } {
  const base = filename.split(/[\\/]/).pop() || "file";
  const lastDot = base.lastIndexOf(".");
  if (lastDot <= 0) {
    return { stem: base, ext: "" };
  }
  return {
    stem: base.slice(0, lastDot),
    ext: base.slice(lastDot + 1).toLowerCase(),
  };
}

function createShortSuffix(): string {
  const timePart = Date.now().toString(36).slice(-4);
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(3);
    crypto.getRandomValues(bytes);
    const randPart = Array.from(bytes, (b) => b.toString(36).padStart(2, "0"))
      .join("")
      .slice(0, 4);
    return `${timePart}${randPart}`;
  }
  const fallback = Math.random().toString(36).slice(2, 6);
  return `${timePart}${fallback}`;
}

function buildCollisionSafeFilename(
  originalName: string,
  overrideExt?: string
): string {
  const { stem, ext } = splitFilename(originalName);
  const safeStem = slugifyBg(stem) || "file";
  const finalExt = (overrideExt ?? ext).replace(/^\./, "").toLowerCase();
  const suffix = createShortSuffix();
  return finalExt
    ? `${safeStem}-${suffix}.${finalExt}`
    : `${safeStem}-${suffix}`;
}

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

/**
 * Detects raster images by BOTH MIME type AND file extension so drag-and-drop
 * uploads with an empty `file.type` never bypass `<canvas>` EXIF stripping.
 */
export function isResizableRasterImage(file: Pick<File, "type" | "name">): boolean {
  const mime = (file.type || "").trim().toLowerCase();
  if (RASTER_IMAGE_MIME_TYPES.has(mime)) {
    return true;
  }
  const { ext } = splitFilename(file.name);
  return RASTER_IMAGE_EXTENSIONS.has(ext);
}

/**
 * Constrains BOTH width and height so landscape and portrait photos alike fit
 * within `MAX_IMAGE_DIMENSION` on their longest edge.
 */
export function calculateConstrainedDimensions(
  width: number,
  height: number,
  maxDimension = MAX_IMAGE_DIMENSION
): { width: number; height: number } {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const longestEdge = Math.max(safeWidth, safeHeight);
  const scale = longestEdge > maxDimension ? maxDimension / longestEdge : 1;
  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
  };
}

/** Throws when a file (a photo: after resizing) is too large to upload. */
export function assertUploadSize(file: Pick<File, "name" | "size">): void {
  if (file.size <= MAX_UPLOAD_MB * 1024 * 1024) return;
  const sizeMb = (file.size / 1024 / 1024).toFixed(1).replace(".", ",");
  throw new Error(
    `Файлът „${file.name}“ е твърде голям (${sizeMb} MB). Качват се файлове до ${MAX_UPLOAD_MB} MB. Намалете PDF файла (напр. сканирайте с по-ниска резолюция) и опитайте отново.`
  );
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(EXIF_STRIP_ERROR_MESSAGE));
    };
    img.src = objectUrl;
  });
}

/**
 * Redraws a raster image onto an HTML `<canvas>` constrained to max 1600px on
 * the longest edge (both landscape and portrait). Redrawing automatically
 * strips EXIF/GPS metadata (GDPR protection for children's photos) and outputs
 * WebP with automatic JPEG fallback. Throws a clear Bulgarian error instead of
 * ever silently uploading an unstripped raw file.
 */
export async function preprocessRasterImage(file: File): Promise<{
  file: File;
  extension: string;
}> {
  if (typeof document === "undefined") {
    throw new Error(EXIF_STRIP_ERROR_MESSAGE);
  }

  let width: number;
  let height: number;
  let drawSource: CanvasImageSource;
  let closeBitmap: (() => void) | undefined;

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      closeBitmap = () => bitmap.close();
    } catch {
      throw new Error(EXIF_STRIP_ERROR_MESSAGE);
    }
  } else {
    const img = await loadHtmlImage(file);
    width = img.naturalWidth || img.width;
    height = img.naturalHeight || img.height;
    drawSource = img;
  }

  try {
    const { width: targetWidth, height: targetHeight } =
      calculateConstrainedDimensions(width, height, MAX_IMAGE_DIMENSION);

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error(EXIF_STRIP_ERROR_MESSAGE);
    }

    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);

    const webpBlob = await canvasToBlob(canvas, "image/webp", WEBP_QUALITY);
    if (webpBlob && webpBlob.type === "image/webp") {
      const processed = new File([webpBlob], file.name, {
        type: "image/webp",
        lastModified: Date.now(),
      });
      return { file: processed, extension: "webp" };
    }

    const jpegBlob = await canvasToBlob(canvas, "image/jpeg", JPEG_QUALITY);
    if (jpegBlob) {
      const processed = new File([jpegBlob], file.name, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      return { file: processed, extension: "jpg" };
    }

    throw new Error(EXIF_STRIP_ERROR_MESSAGE);
  } finally {
    closeBitmap?.();
  }
}

/**
 * Custom TinaCMS Cloudflare R2 Media Store for ДГ № 52 „Илинденче“.
 *
 * - Resizes raster images (JPEG/PNG/WebP, landscape and portrait) to ≤1600px
 *   on the longest edge as WebP (JPEG fallback) in the browser via `<canvas>`,
 *   stripping EXIF/GPS metadata automatically (fails closed if processing fails).
 * - Passes PDFs (`application/pdf`) through untouched.
 * - Refuses files over `MAX_UPLOAD_MB`.
 * - Generates ASCII-transliterated, collision-safe filenames.
 * - Removes the hardcoded 2-second artificial sleep from upstream `S3MediaStore`.
 */
export class IlindencheR2MediaStore extends TinaCloudS3MediaStore {
  constructor(client: Client) {
    super(client);
    this.accept = MEDIA_ACCEPT;
  }

  override async persist(media: MediaUploadOptions[]): Promise<Media[]> {
    const uploaded: Media[] = [];

    for (const item of media) {
      let directory = item.directory || "";
      if (directory.endsWith("/")) {
        directory = directory.slice(0, -1);
      }
      if (directory.startsWith("/")) {
        directory = directory.slice(1);
      }

      let fileToUpload = item.file;
      let overrideExt: string | undefined;

      if (!isPdfFile(item.file) && isResizableRasterImage(item.file)) {
        const processed = await preprocessRasterImage(item.file);
        fileToUpload = processed.file;
        overrideExt = processed.extension;
      } else if (
        item.file.type.toLowerCase().startsWith("image/") ||
        /\.(heic|heif|tif|tiff|avif|gif|bmp|svg)$/i.test(item.file.name)
      ) {
        throw new Error(
          "Поддържат се само снимки във формат JPEG, PNG или WebP (за да се премахнат автоматично EXIF/GPS метаданните). Моля, конвертирайте файла и опитайте отново."
        );
      }

      assertUploadSize(fileToUpload);

      const safeName = buildCollisionSafeFilename(
        fileToUpload.name,
        overrideExt
      );
      const objectKey =
        directory && directory !== "/" ? `${directory}/${safeName}` : safeName;
      const contentType =
        fileToUpload.type ||
        (isPdfFile(fileToUpload)
          ? "application/pdf"
          : "application/octet-stream");

      const query = new URLSearchParams({
        key: objectKey,
        contentType,
      });

      const presignRes = await this.fetchWithBasePath(
        `/api/s3/media/upload_url?${query.toString()}`,
        { method: "GET" }
      );

      if (presignRes.status !== 200) {
        let message = "Грешка при генериране на адрес за качване.";
        try {
          const data = (await presignRes.json()) as { message?: string };
          if (data.message) {
            message = data.message;
          }
        } catch {
          // keep default message
        }
        throw new Error(message);
      }

      const { signedUrl, src, headers } = (await presignRes.json()) as {
        signedUrl?: string;
        src?: string;
        headers?: unknown;
      };

      if (!signedUrl || !src) {
        throw new Error(
          "Неочаквана грешка при генериране на подписан адрес за качване."
        );
      }

      const uploadHeaders = isStringRecord(headers)
        ? headers
        : { "Content-Type": contentType };

      const uploadRes = await fetch(signedUrl, {
        method: "PUT",
        body: fileToUpload,
        headers: uploadHeaders,
      });

      if (!uploadRes.ok) {
        const xmlRes = await uploadRes.text();
        const matches = S3_ERROR_RE.exec(xmlRes);
        console.error("[IlindencheR2MediaStore] R2 PUT failed:", xmlRes);
        if (matches?.[2]) {
          throw new Error(`Грешка при качване: '${matches[2]}'`);
        }
        throw new Error("Неочаквана грешка при качване на файла в R2.");
      }

      uploaded.push({
        directory: item.directory,
        filename: safeName,
        id: objectKey,
        type: "file",
        thumbnails: {
          "75x75": src,
          "400x400": src,
          "1000x1000": src,
        },
        src,
      });
    }

    return uploaded;
  }
}
