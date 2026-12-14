/**
 * Last-commit dates of content files, for real `lastModified` values in the
 * sitemap. Read once at build time from `git log`.
 *
 * Vercel clones shallowly. In a shallow clone the oldest (boundary) commit
 * looks as if it added every file, so its date would be wrong for anything
 * not changed since; files whose newest commit is a boundary commit get no
 * date at all. Without git (or outside a repository) every lookup returns
 * `undefined` and callers fall back to a content date or omit the field.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const COMMIT_MARKER = "__commit__";

/**
 * Parses `git log --format=__commit__ %H %cI --name-only` output into
 * `path -> ISO date of the newest commit touching it`. Commits listed in
 * `boundaryCommits` (shallow-clone grafts) never provide a date.
 */
export function parseGitLogDates(
  output: string,
  boundaryCommits: ReadonlySet<string> = new Set()
): Map<string, string> {
  const dates = new Map<string, string>();
  const seen = new Set<string>();
  let current: { hash: string; date: string } | null = null;

  for (const rawLine of output.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith(`${COMMIT_MARKER} `)) {
      const [, hash, date] = line.split(" ");
      current = hash && date ? { hash, date } : null;
      continue;
    }
    if (!current || seen.has(line)) continue;
    seen.add(line);
    if (!boundaryCommits.has(current.hash)) {
      dates.set(line, current.date);
    }
  }
  return dates;
}

function git(args: string[], cwd: string): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 64 * 1024 * 1024,
  });
}

function readBoundaryCommits(cwd: string): Set<string> {
  if (git(["rev-parse", "--is-shallow-repository"], cwd).trim() !== "true") {
    return new Set();
  }
  const shallowFile = path.resolve(
    cwd,
    git(["rev-parse", "--git-path", "shallow"], cwd).trim()
  );
  const hashes = fs.existsSync(shallowFile)
    ? fs.readFileSync(shallowFile, "utf8").split(/\s+/).filter(Boolean)
    : [];
  return new Set(hashes);
}

let cache: Map<string, string> | null = null;

/** Repo-relative path -> last commit date, for everything under `content/`. */
export function getContentGitDates(cwd = process.cwd()): Map<string, string> {
  if (cache) return cache;
  try {
    const boundary = readBoundaryCommits(cwd);
    const output = git(
      [
        "log",
        `--format=${COMMIT_MARKER} %H %cI`,
        "--name-only",
        "--no-renames",
        "--",
        "content",
      ],
      cwd
    );
    cache = parseGitLogDates(output, boundary);
  } catch {
    cache = new Map();
  }
  return cache;
}

/**
 * Newest date among the given repo-relative files or directories
 * (a directory matches every file below it), or `undefined`.
 */
export function latestDate(
  dates: ReadonlyMap<string, string>,
  sources: readonly string[]
): Date | undefined {
  let latest: Date | undefined;
  for (const [file, iso] of dates) {
    const matches = sources.some(
      (source) => file === source || file.startsWith(`${source.replace(/\/+$/, "")}/`)
    );
    if (!matches) continue;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) continue;
    if (!latest || date > latest) latest = date;
  }
  return latest;
}
