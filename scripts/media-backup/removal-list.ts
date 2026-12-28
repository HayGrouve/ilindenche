/**
 * The removal list: files taken down on purpose, such as a photo whose consent
 * was withdrawn. It lives next to the backup, never in this public repo.
 */
export const REMOVAL_LIST_HEADER = `# Files removed on purpose. The backup never copies them and a restore never
# brings them back. One per line: the path in the bucket or the full address.
# A line that ends in / stands for a whole folder.
# Copies made before a line was added must be deleted by hand; the backup lists them.
`;

export interface RemovalList {
  /** Paths as in the bucket; a folder ends in `/`. */
  entries: readonly string[];
  has(key: string): boolean;
}

/** True for a path that stays inside the folder it is joined to. */
export function isSafeKey(key: string): boolean {
  return (
    key !== "" &&
    !/[\\\0]/.test(key) &&
    key.split("/").every((part) => part !== "" && part !== "." && part !== "..")
  );
}

/**
 * Stops on a line it cannot read: a skipped line would let a removed photo back
 * in without anyone noticing.
 */
export function parseRemovalList(text: string): RemovalList {
  const entries = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      let key = line;
      try {
        if (/^https?:\/\//i.test(line)) {
          key = decodeURIComponent(new URL(line).pathname);
        }
      } catch {
        throw new Error(`Unreadable line in the removal list: ${line}`);
      }
      key = key.replace(/^\/+/, "");
      if (!isSafeKey(key.replace(/\/$/, "")) || key.includes("*")) {
        throw new Error(`Unreadable line in the removal list: ${line}`);
      }
      return key;
    });
  const files = new Set(entries);
  const folders = entries.filter((entry) => entry.endsWith("/"));
  return {
    entries,
    has: (key) => files.has(key) || folders.some((folder) => key.startsWith(folder)),
  };
}
