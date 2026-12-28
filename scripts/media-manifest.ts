import fs from "node:fs";
import type { MediaAssetEntry, MediaManifest } from "./migrate-ilindenche";

/** Stops without a manifest: it is the only record of which photos were removed. */
export function readMediaManifest(manifestPath: string): MediaManifest {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Missing ${manifestPath}. Get it back from git: without it, photos that were removed would come back.`
    );
  }
  return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as MediaManifest;
}

const isPhoto = ({ kind }: MediaAssetEntry) => kind.endsWith("-photo");

/**
 * The files for a new manifest, from what the old site shows now and what the
 * manifest already holds. A photo that was taken out of the manifest stays out,
 * and the others keep their names although the old site still counts it.
 */
export function buildManifestAssets(
  found: readonly MediaAssetEntry[],
  recorded: readonly MediaAssetEntry[]
): Pick<MediaManifest, "summary" | "assets"> {
  const assets = found.flatMap((asset) => {
    if (!isPhoto(asset)) return [asset];
    const known = recorded.find(
      ({ sourceUrl, contentFile }) =>
        sourceUrl === asset.sourceUrl && contentFile === asset.contentFile
    );
    return known ? [known] : [];
  });
  const count = (test: (asset: MediaAssetEntry) => boolean) =>
    assets.filter(test).length;
  return {
    summary: {
      totalAssets: assets.length,
      legacyDownloads: count((a) => a.legacyDownloadId !== undefined),
      legacyUploads: count(
        (a) => a.sourceUrl.includes("/uploads/") && a.kind === "document"
      ),
      googleDrivePdfs: count((a) => a.sourceUrl.includes("drive.google.com")),
      menuPdfs: count((a) => a.kind === "menu"),
      eventPhotos: count((a) => a.kind === "event-photo"),
      projectPhotos: count((a) => a.kind === "project-photo"),
      albumPhotos: count((a) => a.kind === "album-photo"),
    },
    assets,
  };
}
