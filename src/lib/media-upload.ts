import path from "node:path";
import {
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { NextApiHandler, NextApiRequest, NextApiResponse } from "next";
import { isUploadTooLarge, uploadTooLargeMessage } from "./upload-limits";

/** Seconds in which the browser must start the upload. */
const ADDRESS_LIFETIME = 900;

/** What `next-tinacms-s3` answers when it allows an upload. */
interface UploadAddress {
  signedUrl: string;
  src: string;
  headers: { "Content-Type": string };
}

function isUploadAddress(body: unknown): body is UploadAddress {
  return typeof body === "object" && body !== null && "signedUrl" in body;
}

/** The announced size in bytes, or `null` when it is missing or not a size. */
function readSize(value: string | string[] | undefined): number | null {
  return typeof value === "string" && /^[1-9]\d{0,14}$/.test(value)
    ? Number(value)
    : null;
}

/**
 * Limits the size of uploads on the server. The browser sends files straight to
 * R2, so the server never sees them; the address `next-tinacms-s3` hands out
 * accepts any size. This holds that address back and answers with one signed for
 * exactly the announced size, after checking it: R2 refuses a file of any other
 * size, because the `Content-Length` header is part of the signature.
 *
 * The library still decides who may upload, and which names and types.
 */
export function withUploadSizeLimit(
  handler: NextApiHandler,
  storage: { config: S3ClientConfig; bucket: string }
): NextApiHandler {
  // Without WHEN_REQUIRED the address would carry the checksum of an empty file.
  const client = new S3Client({
    ...storage.config,
    requestChecksumCalculation: "WHEN_REQUIRED",
  });

  return async (req: NextApiRequest, res: NextApiResponse) => {
    let address: UploadAddress | undefined;
    const sendJson = res.json.bind(res);
    res.json = (body: unknown) => {
      if (isUploadAddress(body)) {
        address = body;
      } else {
        sendJson(body);
      }
    };
    await handler(req, res);
    if (!address) return;

    const { key, size: rawSize } = req.query;
    // The library signs the tidied path; asking for a tidy one keeps both equal.
    if (typeof key !== "string" || path.posix.normalize(key) !== key) {
      res.status(400);
      return sendJson({ message: "Невалидно име на файл." });
    }

    const size = readSize(rawSize);
    if (size === null) {
      // Also an editor that was open since before this check existed.
      res.status(400);
      return sendJson({
        message:
          "Файлът е празен или размерът му не е известен. Презаредете редактора и опитайте отново.",
      });
    }

    const contentType = address.headers["Content-Type"];
    if (isUploadTooLarge(size, contentType)) {
      res.status(413);
      return sendJson({
        message: uploadTooLargeMessage(path.posix.basename(key), size, contentType),
      });
    }

    const signedUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: storage.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: size,
      }),
      {
        expiresIn: ADDRESS_LIFETIME,
        signableHeaders: new Set(["content-type", "content-length"]),
      }
    );
    sendJson({ ...address, signedUrl });
  };
}
