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
    expect(result.removedOnDisk).toHaveLength(2);
    expect(result.removedOnDisk[0]).toBe(folder.filePath("events/a/01.jpg"));
    expect(result.removedOnDisk[1]).toContain("/previous/events/a/01.jpg/");

    for (const copy of result.removedOnDisk) fs.rmSync(copy);
    const after = await backup();
    expect(after).toMatchObject({ copied: [], removedOnDisk: [], failures: [], files: 2 });
  });

  const FILE = "events/Празник/Снимка й.JPG";
  const COMPOSED = "Снимка й";
  const DECOMPOSED = COMPOSED.normalize("NFD");

  it.each([
    ["the path", FILE],
    ["a slash in front", `/${FILE}`],
    ["another letter case", "EVENTS/празник/снимка Й.jpg"],
    ["an address", `https://media.example.bg/${FILE}`],
    ["an address without https://", `media.example.bg/${FILE}`],
    ["an address with // only", `//media.example.bg/${FILE}`],
    ["a storage address", `pub-0a1b.r2.dev/${FILE}?v=2#top`],
    ["an encoded address", `https://media.example.bg/${encodeURI(FILE)}`],
    ["an encoded path", encodeURI(FILE)],
    ["an encoded address without https://", `media.example.bg/${encodeURI(FILE)}`],
    ["„й“ as two characters", FILE.replace(COMPOSED, DECOMPOSED)],
    ["„й“ as two characters, encoded", encodeURI(FILE.normalize("NFD"))],
    ["the folder", "events/Празник/"],
    ["the folder without a slash", "events/Празник"],
    ["a comma after it", `${FILE},`],
    ["a note after it", `${FILE}  # оттеглено съгласие`],
    ["a comma and a note", `${FILE}, # note`],
    ["quotes", `„${FILE}“`],
    ["straight quotes and a comma", `"${FILE}",`],
    ["spaces and an invisible character", ` \u200b${FILE}\u00a0`],
    ["a byte order mark", `\ufeff${FILE}`],
  ])("keeps a photo out when the line is %s", async (_name, line) => {
    s3.set(FILE, "removed");
    await backup();
    onRemovalList(line);
    s3.files.clear();
    const result = await restoreMedia(storageOf(s3), folder, {
      apply: true,
      includeGone: true,
      overwrite: true,
    });
    expect(result).toMatchObject({ removed: [FILE], unmatchedLines: [], failures: [] });
    expect(s3.files.has(FILE)).toBe(false);
    expect(s3.files.size).toBe(3);
  });

  it("fits a file whose name in the bucket has „й“ as two characters", () => {
    const list = parseRemovalList(FILE);
    expect(list.has(FILE.normalize("NFD"))).toBe(true);
  });

  it("does not reach other files with a similar name", () => {
    const list = parseRemovalList("# note\r\n\r\nprojects/old/\r\nevents/a/01.jpg\n");
    expect(list.has("projects/old/1.jpg")).toBe(true);
    expect(list.has("projects/older.jpg")).toBe(false);
    expect(list.has("projects/old.jpg")).toBe(false);
    expect(list.has("events/a/01.jpg.webp")).toBe(false);
    expect(list.has("events/a/011.jpg")).toBe(false);
  });

  it.each(["events/*.jpg", "../x", "/", "https://x.bg/", "a//b", "a/%2e%2e/b", '","'])(
    "stops on the line %j instead of skipping it",
    (line) => expect(() => parseRemovalList(line)).toThrow(/Unreadable line/)
  );

  it("reports a line that fits no file, and then restores nothing", async () => {
    await backup();
    onRemovalList("events/a/01.jpg", "events/a/O2.jpg", "events/b (стари)");
    const lines = ["events/a/O2.jpg", "events/b (стари)"];
    expect((await backup()).unmatchedLines).toEqual(lines);

    s3.files.clear();
    const options = { apply: true, includeGone: true };
    expect((await restoreMedia(storageOf(s3), folder)).unmatchedLines).toEqual(lines);
    await expect(restoreMedia(storageOf(s3), folder, options)).rejects.toThrow(
      /Nothing was restored[^]*events\/a\/O2\.jpg\n[^]*events\/b \(стари\)/
    );
    expect(s3.writes).toEqual([]);

    await restoreMedia(storageOf(s3), folder, { ...options, allowUnmatched: true });
    expect(s3.writes).toEqual(["documents/plan.pdf", "events/a/02.jpg"]);
  });

  it.each([
    "events/b/09.jpg [confirmed]",
    "events/b/09.jpg [Confirmed]  # махната през 2025 г.",
    "events/b/09.jpg # махната през 2025 г. [confirmed]",
    "https://media.example.bg/events/b/09.jpg, [confirmed]",
  ])("is quiet about the confirmed line %j, which still blocks the file", async (line) => {
    await backup();
    onRemovalList(line);
    expect((await backup()).unmatchedLines).toEqual([]);

    s3.files.delete("events/a/01.jpg");
    const options = { apply: true, includeGone: true };
    const quiet = await restoreMedia(storageOf(s3), folder, options);
    expect(quiet).toMatchObject({ restored: ["events/a/01.jpg"], unmatchedLines: [] });

    // Should the file ever turn up, it is neither copied nor restored.
    s3.set("events/b/09.jpg", "removed");
    const { copied, removedInBucket } = await backup();
    expect({ copied, removedInBucket }).toEqual({
      copied: [],
      removedInBucket: ["events/b/09.jpg"],
    });
    folder.store("events/b/09.jpg", Buffer.from("removed"), new Date());
    s3.files.delete("events/b/09.jpg");
    const later = await restoreMedia(storageOf(s3), folder, options);
    expect(later.removed).toEqual(["events/b/09.jpg"]);
    expect(s3.files.has("events/b/09.jpg")).toBe(false);
  });

  it("confirms only the line that says so, and says how", async () => {
    await backup();
    onRemovalList("events/b/08.jpg", "events/b/09.jpg [confirmed]", "events/b/10.jpg [confirm]");
    const lines = ["events/b/08.jpg", "events/b/10.jpg [confirm]"];
    expect((await backup()).unmatchedLines).toEqual(lines);
    await expect(restoreMedia(storageOf(s3), folder, { apply: true })).rejects.toThrow(
      /add \[confirmed\] to the end of the line/
    );
  });

  it.each(["before", "after"])(
    "knows a line for good when it was added %s the first backup",
    async (when) => {
      if (when === "after") await backup();
      fs.mkdirSync(folder.root, { recursive: true });
      onRemovalList("events/a/01.jpg");
      const { removedOnDisk } = await backup();
      for (const copy of removedOnDisk) fs.rmSync(copy);
      s3.files.delete("events/a/01.jpg");
      for (let run = 0; run < 2; run += 1) {
        expect(await backup()).toMatchObject({
          unmatchedLines: [],
          removedOnDisk: [],
          gone: [],
          failures: [],
          files: 2,
        });
      }
    }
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

describe("a lost index", () => {
  const loseIndex = () => fs.rmSync(path.join(folder.root, "index.json"));

  it("is made again from the files on the disk", async () => {
    await backup();
    const before = folder.readIndex();
    s3.files.delete("events/a/02.jpg");
    loseIndex();

    const result = await backup();
    expect(result.reindexed).toHaveLength(3);
    expect(result).toMatchObject({ gone: ["events/a/02.jpg"], failures: [], files: 3 });
    const after = folder.readIndex();
    // What the bucket still has is read again, so its details are complete.
    expect(after["events/a/01.jpg"]).toEqual(before["events/a/01.jpg"]);
    expect(after["events/a/02.jpg"]).toMatchObject({ contentType: "image/jpeg" });
    expect(fs.existsSync(path.join(folder.root, "previous"))).toBe(false);
    expect((await backup()).reindexed).toEqual([]);
  });

  it("does not stop a restore", async () => {
    await backup();
    loseIndex();
    s3.files.clear();
    const dry = await restoreMedia(storageOf(s3), folder);
    expect(dry.goneBefore).toHaveLength(3);
    const options = { apply: true, includeGone: true };
    const result = await restoreMedia(storageOf(s3), folder, options);
    expect(result).toMatchObject({ failures: [] });
    expect(s3.text("documents/plan.pdf")).toBe("plan");
    expect(s3.files.get("documents/plan.pdf")?.type).toBe("application/pdf");
  });

  it("still keeps removed photos out", async () => {
    await backup();
    onRemovalList("events/a/01.jpg");
    loseIndex();
    expect((await backup()).removedOnDisk).toEqual([folder.filePath("events/a/01.jpg")]);
  });

  it("stops on an index it cannot read", async () => {
    await backup();
    fs.writeFileSync(path.join(folder.root, "index.json"), "{");
    await expect(backup()).rejects.toThrow(/index\.json is damaged/);
  });
});

describe("media restore", () => {
  const all = { apply: true, includeGone: true };

  it("writes nothing without `apply`", async () => {
    await backup();
    s3.files.clear();
    const result = await restoreMedia(storageOf(s3), folder, { includeGone: true });
    expect(result.restored).toHaveLength(3);
    expect(s3.writes).toEqual([]);
  });

  it("rebuilds an emptied bucket, except for removed photos", async () => {
    await backup();
    const original = new Map(s3.files);
    onRemovalList("events/a/02.jpg");
    s3 = new FakeS3();

    const result = await restoreMedia(storageOf(s3), folder, all);
    expect(result).toMatchObject({ removed: ["events/a/02.jpg"], failures: [] });
    original.delete("events/a/02.jpg");
    // The same content, type and cache time.
    expect(new Map([...s3.files].sort())).toEqual(new Map([...original].sort()));
    expect(await restoreMedia(storageOf(s3), folder)).toMatchObject({
      same: 2,
      goneRecently: [],
      goneBefore: [],
    });
  });

  it("does not bring back deleted files on its own, and tells when they went", async () => {
    await backup();
    s3.files.delete("events/a/02.jpg");
    await backup();
    s3.files.delete("events/a/01.jpg");

    const result = await restoreMedia(storageOf(s3), folder, { apply: true });
    expect(result).toMatchObject({
      restored: [],
      goneRecently: ["events/a/01.jpg"],
      goneBefore: ["events/a/02.jpg"],
    });
    expect(s3.writes).toEqual([]);

    const recent = await restoreMedia(storageOf(s3), folder, { ...all, onlyRecent: true });
    expect(recent).toMatchObject({
      restored: ["events/a/01.jpg"],
      goneBefore: ["events/a/02.jpg"],
    });
    await restoreMedia(storageOf(s3), folder, all);
    expect(s3.text("events/a/02.jpg")).toBe("two");
  });

  it("remembers when a removed photo went, in case an older removal list comes back", async () => {
    await backup();
    onRemovalList("events/a/01.jpg");
    s3.files.delete("events/a/01.jpg");
    await backup();
    fs.writeFileSync(folder.removalListPath, "");

    const result = await restoreMedia(storageOf(s3), folder, { ...all, onlyRecent: true });
    expect(result).toMatchObject({ restored: [], goneBefore: ["events/a/01.jpg"] });
    expect(s3.files.has("events/a/01.jpg")).toBe(false);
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
    await restoreMedia(storageOf(s3), folder, { ...all, prefix: "events/" });
    expect([...s3.files.keys()]).toEqual(["events/a/01.jpg", "events/a/02.jpg"]);
  });

  it("does not upload a damaged copy, and reports a failed upload", async () => {
    await backup();
    fs.writeFileSync(folder.filePath("events/a/01.jpg"), "bad");
    s3.files.clear();
    s3.dropWrites = true;
    const result = await restoreMedia(storageOf(s3), folder, all);
    expect(result.restored).toEqual([]);
    expect(result.failures).toHaveLength(3);
    expect(s3.writes).not.toContain("events/a/01.jpg");
  });
});
