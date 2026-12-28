import { S3Client } from "@aws-sdk/client-s3";

/** The R2 client of the scripts, from the variables in `.env.example`. */
export function createR2Client(): { client: S3Client; bucket: string } {
  const bucket = process.env.S3_BUCKET?.trim() || "";
  const rawEndpoint = process.env.S3_ENDPOINT?.trim().replace(/\/+$/, "") || "";
  const endpoint =
    bucket && rawEndpoint.endsWith(`/${bucket}`)
      ? rawEndpoint.slice(0, -(bucket.length + 1))
      : rawEndpoint;
  const region = process.env.S3_REGION?.trim() || "auto";
  const accessKeyId =
    process.env.S3_ACCESS_KEY_ID?.trim() ||
    process.env.S3_ACCESS_KEY?.trim() ||
    "";
  const secretAccessKey =
    process.env.S3_SECRET_ACCESS_KEY?.trim() ||
    process.env.S3_SECRET_KEY?.trim() ||
    "";

  const missing: string[] = [];
  if (!bucket) missing.push("S3_BUCKET");
  if (!endpoint) missing.push("S3_ENDPOINT");
  if (!accessKeyId) missing.push("S3_ACCESS_KEY_ID");
  if (!secretAccessKey) missing.push("S3_SECRET_ACCESS_KEY");

  if (missing.length > 0) {
    throw new Error(
      `Missing required R2 environment variables: ${missing.join(", ")}.\n` +
        `Populate them from .env.local.`
    );
  }

  const client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return { client, bucket };
}
