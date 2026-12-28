import type { Failure } from "./backup";
import { hash, type BackupFolder } from "./folder";
import type { MediaStorage } from "./storage";

export interface RestoreOptions {
  /** Without it nothing is written. */
  apply?: boolean;
  /** Also replace files that differ in the bucket. */
  overwrite?: boolean;
  /** Also bring back files that were gone from the bucket at the last backup. */
  includeGone?: boolean;
  /** Only files whose path starts with this. */
  prefix?: string;
}

export interface RestoreResult {
  /** Uploaded, or what would be uploaded in a dry run. */
  restored: string[];
  same: number;
  /** Left alone: the bucket has another version. */
  different: string[];
  /** Left alone: already gone from the bucket at the last backup. */
  gone: string[];
  /** Left alone: on the removal list. */
  removed: string[];
  failures: Failure[];
}

/** Puts files from the backup back in the bucket. Never deletes anything there. */
export async function restoreMedia(
  storage: MediaStorage,
  folder: BackupFolder,
  options: RestoreOptions = {}
): Promise<RestoreResult> {
  const removed = folder.readRemovalList();
  const index = folder.readIndex();
  if (Object.keys(index).length === 0) {
    throw new Error(`There is no backup in ${folder.root}.`);
  }
  const remote = new Map((await storage.list()).map((file) => [file.key, file]));
  const result: RestoreResult = {
    restored: [],
    same: 0,
    different: [],
    gone: [],
    removed: [],
    failures: [],
  };

  for (const [key, entry] of Object.entries(index)) {
    if (options.prefix && !key.startsWith(options.prefix)) continue;
    if (removed.has(key)) {
      result.removed.push(key);
      continue;
    }
    const current = remote.get(key);
    if (current && current.size === entry.size && current.etag === entry.etag) {
      result.same += 1;
      continue;
    }
    if (!current && entry.goneSince && !options.includeGone) {
      result.gone.push(key);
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
