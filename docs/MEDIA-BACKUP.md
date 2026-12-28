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
| `index.json` | Size, checksum and type of each file |
| `removed.txt` | The removal list (below) |

## A photo removed for privacy

Deleting it from the site and from R2 is not enough: **it must leave the backup too.**

1. Delete the photo from the bucket, as `docs/CMS-GUIDE-BG.md` describes.
2. Add its path or full address as a new line in `removed.txt`, for example `events/2030-01-01-primer/01.jpg`. The list stays next to the backup. Never put it in this repo or in an issue.
3. Run `pnpm media:backup`. It lists the copies that are still on the computer, older versions included.
4. Delete those copies by hand, here and on every other disk that holds the backup, and copy the new `removed.txt` there.
5. Run `pnpm media:backup` again. It should list nothing under "On the removal list".

If the same photo was uploaded under more than one name, add every name.

## Restore

```bash
pnpm media:restore                    # shows what would happen, writes nothing
pnpm media:restore --apply            # uploads what is missing
```

A restore needs a token that can write. It checks each copy before the upload and each file after it, and never deletes anything from the bucket. Three kinds of files are left alone and listed:

- **On the removal list.** No option brings these back.
- **Gone from the bucket before the last backup.** Staff probably deleted them on purpose. Read the list, add anything removed for privacy to `removed.txt`, and only then use `--include-gone`.
- **Different in the bucket.** `--overwrite` replaces them with the copy, for the whole bucket or, with `--prefix=events/2030-01-01-primer/`, for one folder. The version in the bucket is lost unless you run a backup first.

To bring back an older version, copy it from `previous/` and upload it in the CMS.

**To practise**, create an empty bucket, set `S3_BUCKET` to its name for one command (`S3_BUCKET=<name> pnpm media:restore --apply`), look at the result and delete the bucket. `tests/media-backup.test.ts` runs the same steps against a bucket in memory.
