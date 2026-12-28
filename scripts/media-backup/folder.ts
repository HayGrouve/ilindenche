import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  parseRemovalList,
  REMOVAL_LIST_HEADER,
  type RemovalList,
} from "./removal-list";
import type { FileHeaders } from "./storage";

export interface IndexEntry extends FileHeaders {
  size: number;
  sha256: string;
  /** The bucket's own checksum when the file was copied. */
  etag: string;
  lastModified?: string;
  /** When a backup first found the file missing from the bucket. */
  goneSince?: string;
  /** Made from the copy on the disk, because the index had no such file. */
  rebuilt?: boolean;
}

export type BackupIndex = Record<string, IndexEntry>;

export const hash = (algorithm: "md5" | "sha256", body: Buffer) =>
  createHash(algorithm).update(body).digest("hex");

/** For a file whose type is known only from its name. */
const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** The folder on this computer. Nothing here deletes a file. */
export class BackupFolder {
  readonly removalListPath: string;
  private readonly indexPath: string;

  constructor(readonly root: string) {
    this.indexPath = path.join(root, "index.json");
    this.removalListPath = path.join(root, "removed.txt");
  }

  /** Photos of children must not end up in a commit, so no repo may hold it. */
  assertOutsideGit(): void {
    let folder = path.resolve(this.root);
    for (;;) {
      if (fs.existsSync(path.join(folder, ".git"))) {
        throw new Error(
          `The backup folder ${this.root} is inside a git repository (${folder}). Choose another one with --dir.`
        );
      }
      const parent = path.dirname(folder);
      if (parent === folder) return;
      folder = parent;
    }
  }

  /** Makes a new backup folder, or stops if an existing one lost its list. */
  prepare(): void {
    fs.mkdirSync(this.root, { recursive: true, mode: 0o700 });
    if (fs.existsSync(this.removalListPath)) return;
    if (
      fs.existsSync(this.indexPath) ||
      fs.existsSync(path.join(this.root, "files"))
    ) {
      this.readRemovalList(); // explains what is wrong
    }
    fs.writeFileSync(this.removalListPath, REMOVAL_LIST_HEADER, { mode: 0o600 });
  }

  readRemovalList(): RemovalList {
    if (!fs.existsSync(this.removalListPath)) {
      throw new Error(
        `${this.removalListPath} is missing. It says which photos must not come back. Put it back, or create an empty file if nothing was ever removed.`
      );
    }
    return parseRemovalList(fs.readFileSync(this.removalListPath, "utf8"));
  }

  readIndex(): BackupIndex {
    if (!fs.existsSync(this.indexPath)) return {};
    try {
      return JSON.parse(fs.readFileSync(this.indexPath, "utf8")) as BackupIndex;
    } catch {
      throw new Error(
        `${this.indexPath} is damaged. Rename it and run the backup, which makes a new one from the files.`
      );
    }
  }

  /**
   * Adds the files that are on the disk but not in the index, as when the index
   * was lost. Damage to such a file cannot be noticed.
   */
  addMissingEntries(index: BackupIndex): string[] {
    const added = this.storedKeys("files").filter((key) => !index[key]);
    for (const key of added) {
      const body = fs.readFileSync(this.filePath(key));
      index[key] = {
        size: body.length,
        sha256: hash("sha256", body),
        etag: hash("md5", body),
        contentType: CONTENT_TYPES[path.extname(key).toLowerCase()],
        rebuilt: true,
      };
    }
    return added;
  }

  writeIndex(index: BackupIndex): void {
    const sorted = Object.fromEntries(
      Object.entries(index).sort(([a], [b]) => (a < b ? -1 : 1))
    );
    this.replaceFile(this.indexPath, `${JSON.stringify(sorted, null, 2)}\n`);
  }

  filePath(key: string): string {
    return path.join(this.root, "files", ...key.split("/"));
  }

  /** The stored file, or `null` when it is missing or no longer what was copied. */
  readVerified(key: string, entry: IndexEntry): Buffer | null {
    const file = this.filePath(key);
    if (!fs.existsSync(file)) return null;
    const body = fs.readFileSync(file);
    return body.length === entry.size && hash("sha256", body) === entry.sha256
      ? body
      : null;
  }

  /** Stores a file and moves an older one with the same name to `previous/`. */
  store(key: string, body: Buffer, now: Date): void {
    const file = this.filePath(key);
    if (fs.existsSync(file)) {
      const old = hash("sha256", fs.readFileSync(file));
      if (old !== hash("sha256", body)) {
        const stamp = now.toISOString().replace(/[:.]/g, "-");
        const previous = path.join(
          this.root,
          "previous",
          ...key.split("/"),
          `${stamp}-${old.slice(0, 8)}${path.extname(key)}`
        );
        fs.mkdirSync(path.dirname(previous), { recursive: true, mode: 0o700 });
        fs.renameSync(file, previous);
      }
    }
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    this.replaceFile(file, body);
    if (hash("sha256", fs.readFileSync(file)) !== hash("sha256", body)) {
      throw new Error("The copy on the disk differs from the file in the bucket.");
    }
  }

  /** Copies still stored although they are on the removal list. */
  findRemoved(list: RemovalList): string[] {
    return [
      ...this.storedKeys("files")
        .filter((key) => list.has(key))
        .map((key) => this.filePath(key)),
      // In `previous/` the name of the file is a folder with its versions.
      ...this.storedKeys("previous")
        .filter((key) => list.has(path.posix.dirname(key)))
        .map((key) => path.join(this.root, "previous", ...key.split("/"))),
    ];
  }

  /** Every file the backup holds, older versions included, as in the bucket. */
  allKeys(): string[] {
    return [
      ...this.storedKeys("files"),
      ...this.storedKeys("previous").map((key) => path.posix.dirname(key)),
    ];
  }

  private storedKeys(area: "files" | "previous"): string[] {
    const top = path.join(this.root, area);
    if (!fs.existsSync(top)) return [];
    return fs
      .readdirSync(top, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        path
          .relative(top, path.join(entry.parentPath, entry.name))
          .split(path.sep)
          .join("/")
      )
      .sort();
  }

  private replaceFile(file: string, body: Buffer | string): void {
    const part = path.join(this.root, ".part");
    fs.writeFileSync(part, body, { mode: 0o600 });
    fs.renameSync(part, file);
  }
}
