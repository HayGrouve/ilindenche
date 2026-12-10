import fs from "node:fs";
import path from "node:path";
import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import matter from "gray-matter";
import sharp from "sharp";
import { DEFAULT_MEDIA_CDN_URL } from "../src/lib/redirects";
import type { MediaAssetEntry, MediaManifest } from "./migrate-ilindenche";

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, "scripts", "media-manifest.json");
const MAX_IMAGE_EDGE = 1600;

interface CliOptions {
  dryRun: boolean;
  force: boolean;
  patchContent: boolean;
  only: "all" | "documents" | "menus" | "images";
}

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    dryRun: false,
    force: false,
    patchContent: false,
    only: "all",
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--force") {
      options.force = true;
    } else if (arg === "--patch-content") {
      options.patchContent = true;
    } else if (arg.startsWith("--only=")) {
      const value = arg.slice("--only=".length);
      if (
        value === "all" ||
        value === "documents" ||
        value === "menus" ||
        value === "images"
      ) {
        options.only = value;
      } else {
        throw new Error(
          `Unsupported --only value "${value}". Use: all | documents | menus | images`
        );
      }
    }
  }

  return options;
}

function filterAssets(
  assets: readonly MediaAssetEntry[],
  only: CliOptions["only"]
): MediaAssetEntry[] {
  if (only === "all") return [...assets];
  if (only === "documents") {
    return assets.filter((a) => a.kind === "document");
  }
  if (only === "menus") {
    return assets.filter((a) => a.kind === "menu");
  }
  return assets.filter(
    (a) =>
      a.kind === "event-photo" ||
      a.kind === "project-photo" ||
      a.kind === "album-photo"
  );
}

function readManifest(): MediaManifest {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(
      `Missing ${MANIFEST_PATH}. Run "pnpm run migrate:content" first.`
    );
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as MediaManifest;
}

function createR2Client(): {
  client: S3Client;
  bucket: string;
} {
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
        `Populate them from .env.local (or run with --dry-run to inspect the upload plan).`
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

async function objectExists(
  client: S3Client,
  bucket: string,
  key: string
): Promise<boolean> {
  try {
    await client.send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return true;
  } catch (error: unknown) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })
      ?.$metadata?.httpStatusCode;
    const name = (error as { name?: string })?.name;
    if (status === 404 || name === "NotFound" || name === "NoSuchKey") {
      return false;
    }
    throw error;
  }
}

async function downloadSourceAsset(asset: MediaAssetEntry): Promise<Buffer> {
  const res = await fetch(asset.sourceUrl, {
    redirect: "follow",
    headers: {
      "User-Agent": "IlindencheR2Uploader/1.0 (+https://ilindenche.net)",
    },
  });

  if (!res.ok) {
    throw new Error(
      `Failed to download ${asset.sourceUrl}: HTTP ${res.status} ${res.statusText}`
    );
  }

  const contentType = res.headers.get("content-type") || "";
  const buffer = Buffer.from(await res.arrayBuffer());

  // Guard against Google Drive returning an HTML virus-scan warning page instead of the PDF
  if (
    asset.contentType === "application/pdf" &&
    contentType.includes("text/html")
  ) {
    const html = buffer.toString("utf8");
    const confirmMatch = /confirm=([0-9A-Za-z_-]+)/.exec(html);
    const idMatch = /[?&]id=([0-9A-Za-z_-]+)/.exec(asset.sourceUrl);
    if (confirmMatch && idMatch) {
      const retryUrl = `https://drive.usercontent.google.com/download?id=${idMatch[1]}&export=download&confirm=${confirmMatch[1]}`;
      const retryRes = await fetch(retryUrl, { redirect: "follow" });
      if (!retryRes.ok) {
        throw new Error(
          `Google Drive confirm download failed for ${asset.id}: HTTP ${retryRes.status}`
        );
      }
      return Buffer.from(await retryRes.arrayBuffer());
    }
    throw new Error(
      `Expected PDF for ${asset.id} (${asset.sourceUrl}), received HTML instead.`
    );
  }

  return buffer;
}

/**
 * Strips EXIF/GPS metadata and constrains raster images to <= 1600px on the
 * longest edge (matching ADR-0001 / IlindencheR2MediaStore). PDFs and PPTX
 * files pass through untouched.
 */
async function prepareUploadPayload(
  asset: MediaAssetEntry,
  rawBuffer: Buffer
): Promise<{ body: Buffer; contentType: string }> {
  const isPhoto =
    asset.kind === "event-photo" ||
    asset.kind === "project-photo" ||
    asset.kind === "album-photo";

  if (!isPhoto) {
    return { body: rawBuffer, contentType: asset.contentType };
  }

  const pipeline = sharp(rawBuffer)
    .rotate() // Apply EXIF orientation before stripping metadata
    .resize({
      width: MAX_IMAGE_EDGE,
      height: MAX_IMAGE_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    });

  if (asset.contentType === "image/png") {
    const body = await pipeline.png({ compressionLevel: 9 }).toBuffer();
    return { body, contentType: "image/png" };
  }

  if (asset.contentType === "image/webp") {
    const body = await pipeline.webp({ quality: 84 }).toBuffer();
    return { body, contentType: "image/webp" };
  }

  const body = await pipeline.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return { body, contentType: "image/jpeg" };
}

function patchContentFilesWithUploadedImages(
  assets: readonly MediaAssetEntry[],
  cdnUrl: string
): number {
  const photosByFile = new Map<string, MediaAssetEntry[]>();
  for (const asset of assets) {
    if (
      (asset.kind === "event-photo" ||
        asset.kind === "project-photo" ||
        asset.kind === "album-photo") &&
      asset.contentFile
    ) {
      const list = photosByFile.get(asset.contentFile) ?? [];
      list.push(asset);
      photosByFile.set(asset.contentFile, list);
    }
  }

  let patchedCount = 0;
  for (const [relativePath, fileAssets] of photosByFile) {
    const absPath = path.join(ROOT, relativePath);
    if (!fs.existsSync(absPath)) continue;

    const cover =
      fileAssets.find((a) => a.role === "cover") ?? fileAssets[0];
    const galleryEntries = fileAssets.map((a) => ({
      src: `${cdnUrl}/${a.r2Key}`,
    }));

    if (absPath.endsWith(".json")) {
      const parsed = JSON.parse(fs.readFileSync(absPath, "utf8")) as Record<
        string,
        unknown
      >;
      if (cover) {
        parsed.coverImage = `${cdnUrl}/${cover.r2Key}`;
      }
      parsed.photos = galleryEntries;
      fs.writeFileSync(
        absPath,
        `${JSON.stringify(parsed, null, 2)}\n`,
        "utf8"
      );
      patchedCount += 1;
    } else if (absPath.endsWith(".mdx") || absPath.endsWith(".md")) {
      const raw = fs.readFileSync(absPath, "utf8");
      const parsed = matter(raw);
      if (cover) {
        parsed.data.coverImage = `${cdnUrl}/${cover.r2Key}`;
      }
      parsed.data.gallery = galleryEntries;
      const updated = matter.stringify(parsed.content, parsed.data);
      fs.writeFileSync(absPath, updated, "utf8");
      patchedCount += 1;
    }
  }

  return patchedCount;
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  const manifest = readManifest();
  const targets = filterAssets(manifest.assets, options.only);

  console.log(
    `Loaded manifest (${manifest.assets.length} total assets). Selected ${targets.length} assets (--only=${options.only}).`
  );

  if (options.dryRun) {
    for (const asset of targets) {
      console.log(
        `[dry-run] ${asset.kind.padEnd(13)} ${asset.r2Key} <- ${asset.sourceUrl}`
      );
    }
    console.log(
      `\nDry run complete: ${targets.length} assets validated. Supply S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY and re-run without --dry-run to upload.`
    );
    return;
  }

  const { client, bucket } = createR2Client();
  let uploaded = 0;
  let skipped = 0;
  let failed = 0;

  for (const asset of targets) {
    try {
      if (!options.force) {
        const exists = await objectExists(client, bucket, asset.r2Key);
        if (exists) {
          skipped += 1;
          console.log(`[skip]     ${asset.r2Key} (already exists in R2)`);
          continue;
        }
      }

      const rawBuffer = await downloadSourceAsset(asset);
      const { body, contentType } = await prepareUploadPayload(
        asset,
        rawBuffer
      );

      // IMPORTANT: No ACL header — Cloudflare R2 rejects x-amz-acl
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: asset.r2Key,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );

      uploaded += 1;
      console.log(
        `[uploaded] ${asset.r2Key} (${(body.length / 1024).toFixed(1)} KB, ${contentType})`
      );
    } catch (error: unknown) {
      failed += 1;
      console.error(
        `[error]    ${asset.r2Key} <- ${asset.sourceUrl}:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  if (options.patchContent && failed === 0) {
    const canonicalCdnUrl = DEFAULT_MEDIA_CDN_URL.replace(/\/$/, "");
    const patched = patchContentFilesWithUploadedImages(
      targets,
      canonicalCdnUrl
    );
    console.log(
      `Patched ${patched} content files with canonical ${canonicalCdnUrl} image URLs.`
    );
  }

  console.log(
    `\nR2 upload summary: uploaded=${uploaded}, skipped=${skipped}, failed=${failed}`
  );
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  console.error("R2 upload failed:", error);
  process.exit(1);
});
