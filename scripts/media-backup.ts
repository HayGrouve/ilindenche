/**
 * Backup and restore of the photo storage: see `docs/MEDIA-BACKUP.md`.
 *
 *   pnpm media:backup  [--dir=<folder>]
 *   pnpm media:restore [--dir=<folder>] [--prefix=<path>] [--include-gone [--only-recent]]
 *                      [--overwrite] [--allow-unmatched] [--apply]
 */
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { backupMedia, type Failure } from "./media-backup/backup";
import { BackupFolder } from "./media-backup/folder";
import { CONFIRM_ADVICE } from "./media-backup/removal-list";
import { restoreMedia } from "./media-backup/restore";
import { createS3Storage } from "./media-backup/storage";
import { createR2Client } from "./r2-client";

const DEFAULT_DIR = path.join(os.homedir(), "backups", "ilindenche-media");

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function printList(title: string, lines: readonly string[]): void {
  if (lines.length === 0) return;
  console.log(`\n${title} (${lines.length}):`);
  for (const line of lines) console.log(`  ${line}`);
}

function printFailures(failures: readonly Failure[]): void {
  printList("FAILED", failures.map(({ key, reason }) => `${key}: ${reason}`));
  if (failures.length > 0) process.exitCode = 1;
}

function warnUnmatched(lines: readonly string[], folder: BackupFolder): void {
  if (lines.length === 0) return;
  console.error(
    `\n!!! WARNING: ${lines.length} line(s) of ${folder.removalListPath} fit no file.\n` +
      "!!! If a line is misspelt, the removed photo is still copied and can come back:"
  );
  for (const line of lines) console.error(`!!!   ${line}`);
  console.error(`!!! ${CONFIRM_ADVICE}`);
}

function openFolder(dir: string | undefined): BackupFolder {
  const chosen = dir || process.env.MEDIA_BACKUP_DIR?.trim() || DEFAULT_DIR;
  const folder = new BackupFolder(path.resolve(chosen.replace(/^~(?=\/|$)/, os.homedir())));
  folder.assertOutsideGit();
  return folder;
}

function openStorage() {
  const { client, bucket } = createR2Client();
  return createS3Storage(client, bucket);
}

async function backup(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: { dir: { type: "string" } } });
  const folder = openFolder(values.dir);
  const result = await backupMedia(openStorage(), folder);
  console.log(
    `Copied ${result.copied.length}, unchanged ${result.unchanged}. ` +
      `The backup in ${folder.root} holds ${result.files} files, ${megabytes(result.bytes)}.`
  );
  printList("Added to the index from the files on the disk", result.reindexed);
  printList("No longer in the bucket, kept here", result.gone);
  printList(
    "On the removal list but still in the bucket: delete them there",
    result.removedInBucket
  );
  printList(
    "On the removal list but still on this computer: delete them by hand",
    result.removedOnDisk
  );
  warnUnmatched(result.unmatchedLines, folder);
  printFailures(result.failures);
}

async function restore(args: string[]): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      dir: { type: "string" },
      prefix: { type: "string" },
      apply: { type: "boolean" },
      overwrite: { type: "boolean" },
      "include-gone": { type: "boolean" },
      "only-recent": { type: "boolean" },
      "allow-unmatched": { type: "boolean" },
    },
  });
  const folder = openFolder(values.dir);
  const result = await restoreMedia(openStorage(), folder, {
    apply: values.apply,
    overwrite: values.overwrite,
    includeGone: values["include-gone"],
    onlyRecent: values["only-recent"],
    allowUnmatched: values["allow-unmatched"],
    prefix: values.prefix,
  });
  printList(values.apply ? "Restored" : "Would be restored", result.restored);
  printList("Different in the bucket, left alone (--overwrite replaces them)", result.different);
  printList(
    "Deleted from the bucket since the last backup, left alone (--include-gone brings them back)",
    result.goneRecently
  );
  printList(
    "Already gone from the bucket at the last backup, left alone (--include-gone without --only-recent brings them back)",
    result.goneBefore
  );
  printList("On the removal list, never restored", result.removed);
  warnUnmatched(result.unmatchedLines, folder);
  printFailures(result.failures);
  console.log(
    `\n${result.same} files are already the same.` +
      (values.apply ? "" : " Dry run: nothing was written. Add --apply to restore what is listed under „Would be restored“.")
  );
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  const args = rest.filter((arg) => arg !== "--");
  if (command === "backup") return backup(args);
  if (command === "restore") return restore(args);
  throw new Error("Use: backup or restore.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
