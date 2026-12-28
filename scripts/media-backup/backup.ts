import { hash, type BackupFolder, type BackupIndex } from "./folder";
import { isSafeKey } from "./removal-list";
import type { MediaStorage, RemoteFile } from "./storage";

export interface Failure {
  key: string;
  reason: string;
}

export interface BackupResult {
  copied: string[];
  unchanged: number;
  /** In the backup but no longer in the bucket. */
  gone: string[];
  /** In the bucket although they are on the removal list. */
  removedInBucket: string[];
  /** Paths on this computer that should be deleted by hand. */
  removedOnDisk: string[];
  /** Lines of the removal list that fit no file, now or before. */
  unmatchedLines: string[];
  /** On this computer but not in the index, so added to it. */
  reindexed: string[];
  failures: Failure[];
  files: number;
  bytes: number;
}

const reasonOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** An MD5 of the content, unless the file was uploaded in parts. */
const isMd5 = (etag: string) => /^[0-9a-f]{32}$/.test(etag);

async function download(storage: MediaStorage, file: RemoteFile) {
  const { body, headers } = await storage.get(file.key);
  if (body.length !== file.size) {
    throw new Error(`Got ${body.length} bytes instead of ${file.size}.`);
  }
  if (isMd5(file.etag) && hash("md5", body) !== file.etag) {
    throw new Error("The checksum does not match. Run the backup again.");
  }
  return { body, headers };
}

/**
 * Copies what is new or changed in the bucket and checks every file that is
 * already here. Never writes to the bucket and never deletes a copy.
 */
export async function backupMedia(
  storage: MediaStorage,
  folder: BackupFolder,
  now = new Date()
): Promise<BackupResult> {
  folder.prepare();
  const removed = folder.readRemovalList();
  const index: BackupIndex = folder.readIndex();
  const reindexed = folder.addMissingEntries(index);
  const remote = await storage.list();
  if (remote.length === 0 && Object.keys(index).length > 0) {
    throw new Error(
      "The bucket is empty but the backup is not. Nothing was changed. To put the files back, see the restore steps."
    );
  }

  const result: BackupResult = {
    copied: [],
    unchanged: 0,
    gone: [],
    removedInBucket: [],
    removedOnDisk: [],
    unmatchedLines: [],
    reindexed,
    failures: [],
    files: 0,
    bytes: 0,
  };

  const present = new Set<string>();
  for (const file of remote) {
    const { key } = file;
    if (key.endsWith("/") && file.size === 0) continue; // a folder's own marker
    present.add(key);
    if (!isSafeKey(key)) {
      result.failures.push({ key, reason: "The name cannot be used as a path." });
      continue;
    }
    if (removed.has(key)) {
      result.removedInBucket.push(key);
      // Remembered, so that the line still fits a file after this one is deleted.
      index[key] ??= { size: file.size, sha256: "", etag: file.etag };
      continue;
    }
    try {
      const known = index[key];
      if (
        known &&
        !known.rebuilt &&
        known.etag === file.etag &&
        known.size === file.size &&
        folder.readVerified(key, known)
      ) {
        delete known.goneSince;
        result.unchanged += 1;
        continue;
      }
      const { body, headers } = await download(storage, file);
      folder.store(key, body, now);
      index[key] = {
        size: body.length,
        sha256: hash("sha256", body),
        etag: file.etag,
        lastModified: file.lastModified,
        ...headers,
      };
      folder.writeIndex(index); // so an interrupted run continues from here
      result.copied.push(key);
    } catch (error) {
      result.failures.push({ key, reason: reasonOf(error) });
    }
  }

  for (const [key, entry] of Object.entries(index)) {
    if (present.has(key)) continue;
    entry.goneSince ??= now.toISOString();
    // Stays in the index, as proof that the line on the list fits a file.
    if (removed.has(key)) continue;
    result.gone.push(key);
    if (!folder.readVerified(key, entry)) {
      result.failures.push({
        key,
        reason: "The copy is missing or damaged, and the bucket no longer has the file.",
      });
    }
  }
  folder.writeIndex(index);

  result.removedOnDisk = folder.findRemoved(removed);
  result.unmatchedLines = removed.unmatched([
    ...remote.map(({ key }) => key),
    ...Object.keys(index),
    ...folder.allKeys(),
  ]);
  const kept = Object.entries(index).filter(([key]) => !removed.has(key));
  result.files = kept.length;
  result.bytes = kept.reduce((sum, [, entry]) => sum + entry.size, 0);
  return result;
}
