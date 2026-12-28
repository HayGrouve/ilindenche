/**
 * The removal list: files taken down on purpose, such as a photo whose consent
 * was withdrawn. It lives next to the backup, never in this public repo.
 */
export const REMOVAL_LIST_HEADER = `# Files removed on purpose. The backup never copies them and a restore never
# brings them back. One per line: the path in the bucket or the full address.
# The path of a folder stands for everything in it.
# Copies made before a line was added must be deleted by hand; the backup lists them.
# If the file was removed before the first backup, end the line with [confirmed].
`;

/**
 * Ends a line whose file was never in a backup, so that it is not reported as a
 * mistake. It may stand before or after a note. The line works as any other.
 */
export const CONFIRMED = "[confirmed]";
export const CONFIRM_ADVICE = `If a file was removed before the first backup and its line is spelt right, add ${CONFIRMED} to the end of the line.`;
const CONFIRMED_RE = /\s*\[confirmed\](?=\s*$|\s+#)/i;

export interface RemovalList {
  has(key: string): boolean;
  /** Unconfirmed lines that fit none of these files: probably misspelt. */
  unmatched(keys: Iterable<string>): string[];
}

/** True for a path that stays inside the folder it is joined to. */
export function isSafeKey(key: string): boolean {
  return (
    key !== "" &&
    !/[\\\0]/.test(key) &&
    key.split("/").every((part) => part !== "" && part !== "." && part !== "..")
  );
}

/** One form for every spelling of a name: „й“ can be one character or two. */
const fold = (text: string) => text.normalize("NFC").toLowerCase().normalize("NFC");

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The paths a line may mean, so that any usual way to write an address works. */
function readLine(line: string): string[] {
  const text = line
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/\s+#.*$/, "")
    .trim()
    .replace(/[,;]+$/, "")
    .replace(/^["'`<„“”]+|["'`>“”]+$/g, "")
    .replace(/[,;]+$/, "")
    .trim();
  const address = text.replace(/^(https?:)?\/\//i, "");
  const [host, ...rest] = address.split("/");
  const forms = [address];
  // „media.example.bg/…“: no folder in the bucket looks like a domain.
  if (rest.length > 0 && /^[^\s/]+\.[a-z]{2,}(:\d+)?$/i.test(host)) {
    forms.push(rest.join("/"));
  }
  return [
    ...new Set(
      forms
        .flatMap((form) => [form, form.replace(/[?#].*$/, "")])
        .flatMap((form) => [form, decode(form)])
        .map((form) => fold(form.replace(/^\/+|\/+$/g, "")))
    ),
  ];
}

export function parseRemovalList(text: string): RemovalList {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\ufeff/, "").trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const paths = readLine(line.replace(CONFIRMED_RE, ""));
      if (!paths.every(isSafeKey) || line.includes("*")) {
        throw new Error(`Unreadable line in the removal list: ${line}`);
      }
      return { line, paths, confirmed: CONFIRMED_RE.test(line) };
    });
  const fits = (paths: readonly string[], key: string) =>
    paths.some((path) => key === path || key.startsWith(`${path}/`));
  return {
    has(key) {
      const folded = fold(key);
      return lines.some(({ paths }) => fits(paths, folded));
    },
    unmatched(keys) {
      const folded = [...keys].map(fold);
      return lines
        .filter(
          ({ paths, confirmed }) =>
            !confirmed && !folded.some((key) => fits(paths, key))
        )
        .map(({ line }) => line);
    },
  };
}
