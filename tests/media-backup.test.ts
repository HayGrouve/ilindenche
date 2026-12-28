// @vitest-environment node
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { backupMedia } from "../scripts/media-backup/backup";
import { BackupFolder } from "../scripts/media-backup/folder";
import { parseRemovalList } from "../scripts/media-backup/removal-list";
import { restoreMedia } from "../scripts/media-backup/restore";
import { createS3Storage } from "../scripts/media-backup/storage";

const md5 = (body: Buffer) => createHash("md5").update(body).digest("hex");

/** A bucket in memory. Any command it does not know, such as a delete, fails. */
class FakeS3 {
  files = new Map<string, { body: Buffer; type?: string; cache?: string }>();
  writes: string[] = [];
  reads: string[] = [];
  /** Changes what a download returns, as a bad connection would. */
  corrupt: ((body: Buffer) => Buffer) | null = null;
  dropWrites = false;

  set(key: string, text: string, type = "image/jpeg") {
    this.files.set(key, { body: Buffer.from(text), type, cache: "max-age=1" });
  }

  text(key: string) {
    return this.files.get(key)?.body.toString();
  }

  send = async (command: unknown): Promise<unknown> => {
    if (command instanceof ListObjectsV2Command) {
      // Two files a page, so paging is always used.
      const keys = [...this.files.keys()].sort();
      const start = Number(command.input.ContinuationToken ?? 0);
      const more = start + 2 < keys.length;
      return {
        IsTruncated: more,
        NextContinuationToken: more ? String(start + 2) : undefined,
        Contents: keys.slice(start, start + 2).map((Key) => {
          const { body } = this.files.get(Key)!;
          return { Key, Size: body.length, ETag: `"${md5(body)}"` };
        }),
      };
    }
    if (command instanceof GetObjectCommand) {
      const key = command.input.Key!;
      this.reads.push(key);
      const { body, type, cache } = this.files.get(key)!;
      const sent = this.corrupt ? this.corrupt(body) : body;
      return {
        Body: { transformToByteArray: async () => new Uint8Array(sent) },
        ContentType: type,
        CacheControl: cache,
      };
    }
    if (command instanceof PutObjectCommand) {
      const { Key, Body, ContentType, CacheControl } = command.input;
      this.writes.push(Key!);
      const body = this.dropWrites ? Buffer.from("") : Buffer.from(Body as Buffer);
      this.files.set(Key!, { body, type: ContentType, cache: CacheControl });
      return {};
    }
    if (command instanceof HeadObjectCommand) {
      const { body } = this.files.get(command.input.Key!)!;
      return { ContentLength: body.length, ETag: `"${md5(body)}"` };
    }
    throw new Error("Unexpected command");
  };
}

let s3: FakeS3;
let root: string;
let folder: BackupFolder;

const storageOf = (fake: FakeS3) =>
  createS3Storage(fake as unknown as S3Client, "media");
const backup = (now?: string) =>
  backupMedia(storageOf(s3), folder, now ? new Date(now) : undefined);
const stored = (key: string) => fs.readFileSync(folder.filePath(key), "utf8");
const onRemovalList = (...lines: string[]) =>
  fs.appendFileSync(folder.removalListPath, `${lines.join("\n")}\n`);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "media-backup-"));
  folder = new BackupFolder(path.join(root, "backup"));
  s3 = new FakeS3();
  s3.set("events/a/01.jpg", "one");
  s3.set("events/a/02.jpg", "two");
  s3.set("documents/plan.pdf", "plan", "application/pdf");
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe("media backup", () => {
  it("copies everything once, and then only what is new or changed", async () => {
    const first = await backup();
    expect(first).toMatchObject({ unchanged: 0, files: 3, bytes: 10, failures: [] });
    expect(first.copied).toHaveLength(3);
    expect(stored("documents/plan.pdf")).toBe("plan");

    s3.reads = [];
    s3.set("events/a/03.jpg", "three");
    s3.set("events/a/01.jpg", "ONE");
    const second = await backup("2027-01-02T03:04:05Z");
    expect(second.copied.sort()).toEqual(["events/a/01.jpg", "events/a/03.jpg"]);
    expect(second.unchanged).toBe(2);
    expect(s3.reads).toHaveLength(2);
    expect(s3.writes).toEqual([]);

    // The older version stays.
    const previous = path.join(folder.root, "previous/events/a/01.jpg");
    const [version] = fs.readdirSync(previous);
    expect(version).toMatch(/^2027-01-02T03-04-05-000Z-[0-9a-f]{8}\.jpg$/);
    expect(fs.readFileSync(path.join(previous, version), "utf8")).toBe("one");
  });

  it("keeps a file that is gone from the bucket and says so", async () => {
    await backup();
    s3.files.delete("events/a/02.jpg");
    const result = await backup();
    expect(result.gone).toEqual(["events/a/02.jpg"]);
    expect(stored("events/a/02.jpg")).toBe("two");
  });

  it("changes nothing when the bucket is suddenly empty", async () => {
    await backup();
    const before = folder.readIndex();
    s3.files.clear();
    await expect(backup()).rejects.toThrow(/bucket is empty/);
    expect(folder.readIndex()).toEqual(before);
  });

  it.each([
    ["cut short", (body: Buffer) => body.subarray(1), /bytes instead of/],
    ["altered", (body: Buffer) => Buffer.alloc(body.length), /checksum/],
  ])("refuses a download that was %s", async (_name, corrupt, reason) => {
    s3.corrupt = corrupt;
    const result = await backup();
    expect(result.copied).toEqual([]);
    expect(result.failures).toHaveLength(3);
    expect(result.failures[0].reason).toMatch(reason);
    expect(fs.existsSync(folder.filePath("events/a/01.jpg"))).toBe(false);

    s3.corrupt = null;
    expect((await backup()).copied).toHaveLength(3);
  });

  it("notices a damaged copy, fetches it again and keeps the damaged one", async () => {
    await backup();
    fs.writeFileSync(folder.filePath("events/a/01.jpg"), "bad");
    const result = await backup();
    expect(result.copied).toEqual(["events/a/01.jpg"]);
    expect(stored("events/a/01.jpg")).toBe("one");
    expect(fs.readdirSync(path.join(folder.root, "previous/events/a/01.jpg"))).toHaveLength(1);
  });

  it("reports a damaged copy that the bucket can no longer replace", async () => {
    await backup();
    fs.writeFileSync(folder.filePath("events/a/01.jpg"), "bad");
    s3.files.delete("events/a/01.jpg");
    expect((await backup()).failures).toMatchObject([{ key: "events/a/01.jpg" }]);
  });

  it("never writes outside its folder", async () => {
    s3.set("../outside.jpg", "x");
    s3.set("events/../../outside.jpg", "x");
    const result = await backup();
    expect(result.failures.map(({ key }) => key).sort()).toEqual([
      "../outside.jpg",
      "events/../../outside.jpg",
    ]);
    expect(fs.readdirSync(root)).toEqual(["backup"]);
  });

  it("refuses a folder inside a git repository", () => {
    fs.mkdirSync(path.join(root, ".git"));
    expect(() => folder.assertOutsideGit()).toThrow(/inside a git repository/);
    expect(() => new BackupFolder(process.cwd()).assertOutsideGit()).toThrow();
  });
});

describe("the removal list", () => {
  it("keeps a removed photo out of the backup and lists copies left behind", async () => {
    await backup();
    s3.set("events/a/01.jpg", "ONE");
    await backup();
    onRemovalList("https://media.example.bg/events/a/01.jpg");
    const result = await backup();
    expect(result.removedInBucket).toEqual(["events/a/01.jpg"]);
    expect(result.removedOnDisk).toEqual([
      path.join(folder.root, "files/events/a/01.jpg"),
      path.join(folder.root, "previous/events/a/01.jpg"),
    ]);

    for (const copy of result.removedOnDisk) fs.rmSync(copy, { recursive: true });
    const after = await backup();
    expect(after).toMatchObject({ copied: [], removedOnDisk: [], failures: [], files: 2 });
  });

  it("reads paths, addresses, folders and comments", () => {
    const list = parseRemovalList(
      "# note\r\n\r\n/events/a/01.jpg\r\nhttps://x.bg/albums/%D0%B0.jpg?v=1\nprojects/old/\n"
    );
    expect(list.entries).toEqual(["events/a/01.jpg", "albums/а.jpg", "projects/old/"]);
    expect(list.has("projects/old/1.jpg")).toBe(true);
    expect(list.has("projects/older.jpg")).toBe(false);
    expect(list.has("events/a/01.jpg.webp")).toBe(false);
  });

  it.each(["events/*.jpg", "../x", "/", "https://x.bg/%E0%A4%A", "a//b"])(
    "stops on the line %j instead of skipping it",
    (line) => expect(() => parseRemovalList(line)).toThrow(/Unreadable line/)
  );

  it("must be there for an existing backup", async () => {
    await backup();
    fs.rmSync(folder.removalListPath);
    await expect(backup()).rejects.toThrow(/removed\.txt is missing/);
    await expect(restoreMedia(storageOf(s3), folder)).rejects.toThrow(
      /removed\.txt is missing/
    );
  });
});

describe("media restore", () => {
  it("writes nothing without `apply`", async () => {
    await backup();
    s3.files.clear();
    const result = await restoreMedia(storageOf(s3), folder);
    expect(result.restored).toHaveLength(3);
    expect(s3.writes).toEqual([]);
  });

  it("rebuilds an emptied bucket, except for removed photos", async () => {
    await backup();
    const original = new Map(s3.files);
    onRemovalList("events/a/02.jpg");
    s3 = new FakeS3();

    const result = await restoreMedia(storageOf(s3), folder, { apply: true });
    expect(result).toMatchObject({ removed: ["events/a/02.jpg"], failures: [] });
    original.delete("events/a/02.jpg");
    // The same content, type and cache time.
    expect(new Map([...s3.files].sort())).toEqual(new Map([...original].sort()));
    expect((await restoreMedia(storageOf(s3), folder)).restored).toEqual([]);
  });

  it("does not bring back what staff deleted, unless asked to", async () => {
    await backup();
    s3.files.delete("events/a/02.jpg");
    await backup();
    s3.files.delete("events/a/01.jpg"); // lost after the last backup

    const result = await restoreMedia(storageOf(s3), folder, { apply: true });
    expect(result.restored).toEqual(["events/a/01.jpg"]);
    expect(result.gone).toEqual(["events/a/02.jpg"]);
    expect(s3.files.has("events/a/02.jpg")).toBe(false);

    await restoreMedia(storageOf(s3), folder, { apply: true, includeGone: true });
    expect(s3.text("events/a/02.jpg")).toBe("two");
  });

  it("replaces a newer version only with `overwrite`", async () => {
    await backup();
    s3.set("events/a/01.jpg", "newer");
    const result = await restoreMedia(storageOf(s3), folder, { apply: true });
    expect(result.different).toEqual(["events/a/01.jpg"]);
    expect(s3.text("events/a/01.jpg")).toBe("newer");

    await restoreMedia(storageOf(s3), folder, { apply: true, overwrite: true });
    expect(s3.text("events/a/01.jpg")).toBe("one");
  });

  it("can be limited to one folder", async () => {
    await backup();
    s3.files.clear();
    await restoreMedia(storageOf(s3), folder, { apply: true, prefix: "events/" });
    expect([...s3.files.keys()]).toEqual(["events/a/01.jpg", "events/a/02.jpg"]);
  });

  it("does not upload a damaged copy, and reports a failed upload", async () => {
    await backup();
    fs.writeFileSync(folder.filePath("events/a/01.jpg"), "bad");
    s3.files.clear();
    s3.dropWrites = true;
    const result = await restoreMedia(storageOf(s3), folder, { apply: true });
    expect(result.restored).toEqual([]);
    expect(result.failures).toHaveLength(3);
    expect(s3.writes).not.toContain("events/a/01.jpg");
  });
});
