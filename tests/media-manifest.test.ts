import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildManifestAssets,
  readMediaManifest,
} from "../scripts/media-manifest";
import type { MediaAssetEntry } from "../scripts/migrate-ilindenche";

function photo(source: number, number = source): MediaAssetEntry {
  const r2Key = `events/primer/0${number}.jpg`;
  return {
    id: `event-primer-0${number}`,
    kind: "event-photo",
    sourceUrl: `https://example.bg/images/${source}.jpg`,
    r2Key,
    cdnUrl: `https://media.example.bg/${r2Key}`,
    contentType: "image/jpeg",
    contentFile: "content/events/primer.mdx",
  };
}

const document: MediaAssetEntry = {
  id: "document-1",
  kind: "document",
  sourceUrl: "https://example.bg/uploads/plan.pdf",
  r2Key: "documents/plan.pdf",
  cdnUrl: "https://media.example.bg/documents/plan.pdf",
  contentType: "application/pdf",
};

describe("the media manifest after a new run of the migration", () => {
  const recorded = [photo(1), photo(3)]; // 2 was taken out

  it("does not bring back a photo that was taken out", () => {
    const { assets, summary } = buildManifestAssets(
      [photo(1), photo(2), photo(3), document],
      recorded
    );
    expect(assets).toEqual([photo(1), photo(3), document]);
    expect(summary).toMatchObject({ totalAssets: 3, eventPhotos: 2, legacyUploads: 1 });
  });

  it("keeps the names when the old site no longer shows that photo either", () => {
    // The third photo is now the second one on the page.
    const { assets } = buildManifestAssets([photo(1), photo(3, 2)], recorded);
    expect(assets.map(({ r2Key }) => r2Key)).toEqual([
      "events/primer/01.jpg",
      "events/primer/03.jpg",
    ]);
  });

  it("cannot be made without the previous one", () => {
    expect(() => readMediaManifest(path.join(__dirname, "no-manifest.json"))).toThrow(
      /Missing .*no-manifest\.json/
    );
  });
});
