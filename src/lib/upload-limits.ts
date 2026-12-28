/**
 * How large an uploaded file may be. Used by the CMS in the browser, for a quick
 * answer, and by `/api/s3` on the server, which is the check that counts.
 *
 * Chosen from the 112 files in storage on 28.12.2026: the largest document is a
 * 15.3 MB scan (the next one 2.7 MB) and the largest photo 1.1 MB, because the
 * CMS shrinks photos to 1600 px first.
 */
export const MAX_DOCUMENT_MB = 20;
export const MAX_PHOTO_MB = 5;

export function uploadLimitMb(contentType: string): number {
  return contentType.trim().toLowerCase().startsWith("image/")
    ? MAX_PHOTO_MB
    : MAX_DOCUMENT_MB;
}

export function isUploadTooLarge(bytes: number, contentType: string): boolean {
  return bytes > uploadLimitMb(contentType) * 1024 * 1024;
}

export function uploadTooLargeMessage(
  fileName: string,
  bytes: number,
  contentType: string
): string {
  const limit = uploadLimitMb(contentType);
  const size = (bytes / 1024 / 1024).toFixed(1).replace(".", ",");
  const [kind, advice] =
    limit === MAX_PHOTO_MB
      ? ["снимки", "Изберете по-малка снимка."]
      : [
          "документи",
          "Намалете PDF файла (напр. сканирайте с по-ниска резолюция) и опитайте отново.",
        ];
  return `Файлът „${fileName}“ е твърде голям (${size} MB). Качват се ${kind} до ${limit} MB. ${advice}`;
}
