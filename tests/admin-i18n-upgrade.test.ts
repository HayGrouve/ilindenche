import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  UI_FRAGMENTS,
  UI_PATTERNS,
  UI_TEXT_ENTRIES,
} from "../tina/admin/i18n/dictionary";

/**
 * Upgrade guard: every English text the translator looks for must still be
 * in the code of the installed TinaCMS (and the libraries it shows text
 * from). When a Tina update rewords a string, this fails with the list of
 * strings to update in tina/admin/i18n/dictionary.ts.
 */

const tinacms = realpathSync(join(__dirname, "../node_modules/tinacms"));
/** pnpm keeps a package's own dependencies next to it. */
const besideTina = (name: string) => realpathSync(join(dirname(tinacms), name));
const besideDayPicker = (name: string) =>
  realpathSync(join(dirname(besideTina("react-day-picker")), name));

function jsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return jsFiles(path);
    return /\.(m?js)$/.test(entry) ? [path] : [];
  });
}

const SOURCES = [
  ...jsFiles(join(tinacms, "dist")),
  // "Choose an option" for select fields.
  join(besideTina("@tinacms/schema-tools"), "dist/index.js"),
  // Date-picker labels ("Go to the Next Month", "Navigation bar"…).
  ...jsFiles(join(besideTina("react-day-picker"), "dist/esm")),
  // Month and weekday names, relative times ("4 days ago").
  ...jsFiles(join(besideDayPicker("date-fns"), "locale/en-US/_lib")),
  // "Suggestions" (reference picker list label).
  join(besideTina("cmdk"), "dist/index.mjs"),
  // Screen-reader drag-and-drop instructions and announcements.
  join(besideTina("@dnd-kit/core"), "dist/core.esm.js"),
  // "Unable to find record …" comes from the local content server (CLI).
  join(
    realpathSync(join(dirname(realpathSync(join(__dirname, "../node_modules/@tinacms/cli"))), "graphql")),
    "dist/index.js",
  ),
];

const corpus = SOURCES.map((file) => readFileSync(file, "utf8")).join("\n");

/**
 * As a whole string literal, so short words ("No", "Su") cannot pass by
 * appearing inside other text.
 */
const isLiteral = (text: string) =>
  ['"', "'", "`"].some((quote) => corpus.includes(quote + text + quote));

describe("dictionary still matches the installed TinaCMS", () => {
  it("finds every whole English text", () => {
    const missing = UI_TEXT_ENTRIES.map(([english]) => english).filter(
      (english) => !isLiteral(english),
    );
    expect(missing).toEqual([]);
  });

  it("finds every split-string piece, spaces included", () => {
    const missing = UI_FRAGMENTS.map(([english]) => english).filter(
      (english) => !isLiteral(english),
    );
    expect(missing).toEqual([]);
  });

  it("finds the literal parts of every pattern", () => {
    const missing = UI_PATTERNS.flatMap(({ source }) => source).filter(
      (piece) => !corpus.includes(piece),
    );
    expect(missing).toEqual([]);
  });
});
