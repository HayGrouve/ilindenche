import { TinaCloudS3MediaStore } from "next-tinacms-s3";
import type { Client, Media, MediaUploadOptions } from "tinacms";
import { slugifyBg } from "../../src/lib/slugify-bg";

const MAX_IMAGE_WIDTH = 1600;
const WEBP_QUALITY = 0.84;
const JPEG_QUALITY = 0.85;

const RASTER_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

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
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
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

function isResizableRasterImage(file: File): boolean {
  return RASTER_IMAGE_MIME_TYPES.has(file.type.toLowerCase());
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
      reject(new Error("Неуспешно зареждане на изображението за обработка."));
    };
    img.src = objectUrl;
  });
}

/**
 * Redraws a raster image onto an HTML `<canvas>` at max width 1600px.
 * Redrawing automatically strips EXIF/GPS metadata (GDPR protection for
 * children's photos) and outputs WebP with automatic JPEG fallback.
 */
async function preprocessRasterImage(file: File): Promise<{
  file: File;
  extension: string;
}> {
  if (typeof document === "undefined") {
    const { ext } = splitFilename(file.name);
    return { file, extension: ext || "jpg" };
  }

  let width: number;
  let height: number;
  let drawSource: CanvasImageSource;
  let closeBitmap: (() => void) | undefined;

  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    width = bitmap.width;
    height = bitmap.height;
    drawSource = bitmap;
    closeBitmap = () => bitmap.close();
  } else {
    const img = await loadHtmlImage(file);
    width = img.naturalWidth || img.width;
    height = img.naturalHeight || img.height;
    drawSource = img;
  }

  try {
    const scale = width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / width : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const { ext } = splitFilename(file.name);
      return { file, extension: ext || "jpg" };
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

    const { ext } = splitFilename(file.name);
    return { file, extension: ext || "jpg" };
  } finally {
    closeBitmap?.();
  }
}

/**
 * Custom TinaCMS Cloudflare R2 Media Store for ДГ № 52 „Илинденче“.
 *
 * - Resizes raster images (JPEG/PNG/WebP) to ≤1600px WebP (JPEG fallback) in
 *   the browser via `<canvas>`, stripping EXIF/GPS metadata automatically.
 * - Passes PDFs (`application/pdf`) through untouched.
 * - Generates ASCII-transliterated, collision-safe filenames.
 * - Removes the hardcoded 2-second artificial sleep from upstream `S3MediaStore`.
 */
export class IlindencheR2MediaStore extends TinaCloudS3MediaStore {
  constructor(client: Client) {
    super(client);
    this.accept = "image/*,application/pdf,.pdf,.pptx,.docx";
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
      }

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
