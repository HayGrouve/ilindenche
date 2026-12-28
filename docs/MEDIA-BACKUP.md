# Backup of the photos and documents

The text of the site is in git. The photos and documents are only in Cloudflare R2, which keeps no older versions: a deleted or replaced file is gone. These two commands copy the bucket to a folder on your computer and put it back.

Both read `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` from `.env.local`. A backup only needs a token that can read.

## Back up

```bash
pnpm media:backup
```

Run it after a large upload, and at least once a month. It copies what is new or changed and checks the size and SHA-256 of every file it already has. It never writes to the bucket and never deletes a copy. It exits with an error if a file could not be copied or checked.

The folder is `~/backups/ilindenche-media`; `--dir=<folder>` or `MEDIA_BACKUP_DIR` choose another. The command refuses a folder inside a git repository, because the photos show children. Keep a second copy of the folder on an encrypted external disk.

| In the folder | What it is |
|---|---|
| `files/` | The files, with the same paths as in the bucket |
| `previous/` | Older versions of files that were replaced |
| `index.json` | Size, checksum and type of each file. If it is lost, the next backup or restore makes the entries again from `files/`, but cannot tell whether those copies are intact |
| `removed.txt` | The removal list (below) |

## A photo removed for privacy

Deleting it from the site and from R2 is not enough: **it must leave the backup too.**

1. Delete the photo from the bucket, as `docs/CMS-GUIDE-BG.md` describes.
2. Add its path or full address as a new line in `removed.txt`, for example `events/2030-01-01-primer/01.jpg`. The list stays next to the backup. Never put it in this repo or in an issue.
3. Run `pnpm media:backup`. It lists the copies that are still on the computer, older versions included.
4. Delete those copies by hand, here and on every other disk that holds the backup, and copy the new `removed.txt` there.
5. Run `pnpm media:backup` again. It should list nothing under "On the removal list".

If the same photo was uploaded under more than one name, add every name. The path of a folder stands for everything in it.

Letter case, an encoded address, a missing `https://`, a comma or a `# note` after the path make no difference. A line that fits no file, now or in an earlier backup, is probably misspelt: both commands print a **WARNING** with it, and a restore refuses to write until it is corrected.

The one exception is a photo that was removed before the first backup, so no backup ever saw it. Check the spelling, then confirm the line once by ending it with `[confirmed]`:

```text
events/2030-01-01-primer/01.jpg [confirmed]
```

A confirmed line still keeps the photo out if it ever turns up; it is only no longer reported. `--allow-unmatched` lets a single restore go on without confirming.

## Restore

```bash
pnpm media:restore                                        # shows what differs, writes nothing
pnpm media:restore --include-gone --only-recent           # shows what would be uploaded
pnpm media:restore --include-gone --only-recent --apply   # uploads it
```

A restore needs a token that can write. It checks each copy before the upload and each file after it, and never deletes anything from the bucket. It cannot know whether a file was lost or deleted on purpose, so it lists these groups and leaves them alone until you ask:

| Listed as | Brought back by |
|---|---|
| Deleted from the bucket since the last backup | `--include-gone` |
| Already gone from the bucket at the last backup, so probably deleted on purpose | `--include-gone`, unless `--only-recent` is there too |
| Different in the bucket. The version there is lost, unless you run a backup first | `--overwrite` |
| On the removal list | nothing |

Before `--include-gone`, read both lists and add anything removed for privacy to `removed.txt`. Keep `--only-recent`: it brings back only what the bucket still held at the last backup. Without it, files that were deleted long ago come back too, and those were probably deleted because someone withdrew consent. `--prefix=events/2030-01-01-primer/` limits a restore to one folder.

To bring back an older version, copy it from `previous/` and upload it in the CMS.

**To practise**, create an empty bucket, set `S3_BUCKET` to its name for one command (`S3_BUCKET=<name> pnpm media:restore --include-gone --only-recent --apply`), look at the result and delete the bucket. `tests/media-backup.test.ts` runs the same steps against a bucket in memory.
