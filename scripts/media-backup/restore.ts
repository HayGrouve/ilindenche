import type { Failure } from "./backup";
import { hash, type BackupFolder } from "./folder";
import { CONFIRM_ADVICE } from "./removal-list";
import type { MediaStorage } from "./storage";

export interface RestoreOptions {
  /** Without it nothing is written. */
  apply?: boolean;
  /** Bring back files that are not in the bucket. */
  includeGone?: boolean;
  /** Of those, only the ones that were still there at the last backup. */
  onlyRecent?: boolean;
  /** Replace files that differ in the bucket. */
  overwrite?: boolean;
  /** Go on although lines of the removal list fit no file. */
  allowUnmatched?: boolean;
  /** Only files whose path starts with this. */
  prefix?: string;
}

export interface RestoreResult {
  /** Uploaded, or what would be uploaded in a dry run. */
  restored: string[];
  same: number;
  /** Left alone: the bucket has another version. */
  different: string[];
  /** Left alone: in the bucket at the last backup, but not now. */
  goneRecently: string[];
  /** Left alone: already gone from the bucket at the last backup. */
  goneBefore: string[];
  /** Left alone: on the removal list. */
  removed: string[];
  /** Lines of the removal list that fit no file, now or before. */
  unmatchedLines: string[];
  failures: Failure[];
}

/**
 * Puts files from the backup back in the bucket. Never deletes anything there.
 * Nobody can tell a lost file from one that staff deleted on purpose, so both
 * kinds are only listed until they are asked for.
 */
export async function restoreMedia(
  storage: MediaStorage,
  folder: BackupFolder,
  options: RestoreOptions = {}
): Promise<RestoreResult> {
  const removed = folder.readRemovalList();
  const index = folder.readIndex();
  folder.addMissingEntries(index);
  if (Object.keys(index).length === 0) {
    throw new Error(`There is no backup in ${folder.root}.`);
  }
  const remote = new Map((await storage.list()).map((file) => [file.key, file]));
  const unmatchedLines = removed.unmatched([
    ...remote.keys(),
    ...Object.keys(index),
    ...folder.allKeys(),
  ]);
  if (options.apply && !options.allowUnmatched && unmatchedLines.length > 0) {
    throw new Error(
      `Nothing was restored. These lines of ${folder.removalListPath} fit no file, so a removed photo could come back:\n` +
        unmatchedLines.map((line) => `  ${line}\n`).join("") +
        `Correct them. ${CONFIRM_ADVICE} To go on once without that, use --allow-unmatched.`
    );
  }

  const result: RestoreResult = {
    restored: [],
    same: 0,
    different: [],
    goneRecently: [],
    goneBefore: [],
    removed: [],
    unmatchedLines,
    failures: [],
  };

  for (const [key, entry] of Object.entries(index)) {
    if (options.prefix && !key.startsWith(options.prefix)) continue;
    if (removed.has(key)) {
      result.removed.push(key);
      continue;
    }
    const current = remote.get(key);
    if (!current) {
      // With a rebuilt index nobody knows when the file went.
      const before = Boolean(entry.goneSince || entry.rebuilt);
      if (!options.includeGone || (before && options.onlyRecent)) {
        (before ? result.goneBefore : result.goneRecently).push(key);
        continue;
      }
    } else if (current.size === entry.size && current.etag === entry.etag) {
      result.same += 1;
      continue;
    }
    const body = folder.readVerified(key, entry);
    if (!body) {
      result.failures.push({ key, reason: "The copy is missing or damaged." });
      continue;
    }
    const md5 = hash("md5", body);
    if (current?.etag === md5) {
      result.same += 1;
      continue;
    }
    if (current && !options.overwrite) {
      result.different.push(key);
      continue;
    }
    if (options.apply) {
      try {
        await storage.put(key, body, entry);
        const stored = await storage.head(key);
        if (stored.size !== body.length || stored.etag !== md5) {
          throw new Error("The file in the bucket differs from the copy.");
        }
      } catch (error) {
        result.failures.push({
          key,
          reason: error instanceof Error ? error.message : String(error),
        });
        continue;
      }
    }
    result.restored.push(key);
  }
  return result;
}
