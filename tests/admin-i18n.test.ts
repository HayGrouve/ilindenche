import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  REFERENCE_GROUP_HEADINGS,
  UI_FRAGMENTS,
  UI_PATTERNS,
  UI_TEXT_ENTRIES,
} from "../tina/admin/i18n/dictionary";
import { translateUiText } from "../tina/admin/i18n/translate";

// Bulgarian values that legitimately contain Latin letters.
const LATIN_ALLOWED = /TinaCMS|Ctrl|Shift|URL|Markdown|Mermaid|https:\/\/|ime-na-faila|\/kontakti/g;

describe("Bulgarian UI dictionary", () => {
  it("has each English text once", () => {
    const seen = new Map<string, string>();
    const conflicts: string[] = [];
    for (const [english, bulgarian] of [...UI_TEXT_ENTRIES, ...UI_FRAGMENTS]) {
      if (seen.has(english)) conflicts.push(`${english} → ${seen.get(english)} / ${bulgarian}`);
      seen.set(english, bulgarian);
    }
    expect(conflicts).toEqual([]);
  });

  it("has no empty or untrimmed whole-text entries", () => {
    for (const [english, bulgarian] of UI_TEXT_ENTRIES) {
      expect(english.trim(), english).toBe(english);
      expect(english).not.toBe("");
      expect(bulgarian.trim(), english).not.toBe("");
    }
    for (const [english, bulgarian] of UI_FRAGMENTS) {
      expect(english.trim(), JSON.stringify(english)).not.toBe("");
      expect(bulgarian.trim(), JSON.stringify(english)).not.toBe("");
    }
  });

  it("translates into Bulgarian, not English", () => {
    const english = [...UI_TEXT_ENTRIES, ...UI_FRAGMENTS].filter(([, bulgarian]) =>
      /[A-Za-z]{2}/.test(bulgarian.replace(LATIN_ALLOWED, "")),
    );
    expect(english).toEqual([]);
  });

  it("never treats a Bulgarian value as English to translate again", () => {
    for (const [, bulgarian] of [...UI_TEXT_ENTRIES, ...UI_FRAGMENTS]) {
      expect(translateUiText(bulgarian), bulgarian).toBeNull();
    }
  });

  it("keeps the shared words consistent", () => {
    const value = (english: string) =>
      UI_TEXT_ENTRIES.find(([key]) => key === english)?.[1];
    expect(value("Save")).toBe("Запазване");
    expect(value("Cancel")).toBe("Отказ");
    expect(value("Delete")).toBe("Изтриване");
    expect(value("Add File")).toBe(value("Create New"));
    expect(value("New Folder")).toBe(value("Add Folder"));
    expect(value("Media")).toBe(value("Media Manager"));
    // Reset sits next to Cancel in its dialog: they must not look alike.
    expect(value("Reset")).not.toMatch(/^Отказ|^Отмяна/);
  });
});

describe("translateUiText", () => {
  it("translates a whole text and keeps the spaces around it", () => {
    expect(translateUiText("Save")).toBe("Запазване");
    expect(translateUiText("  Unsaved changes \n")).toBe("  Има незапазени промени \n");
  });

  it("matches composed pieces exactly, spaces included", () => {
    expect(translateUiText("Delete ")).toBe("Изтриване на ");
    expect(translateUiText("Delete")).toBe("Изтриване");
    expect(translateUiText("Are you sure you want to rename ")).toBe(
      "Наистина ли искате да преименувате ",
    );
  });

  it("leaves content and unknown text alone", () => {
    expect(translateUiText("Коледно тържество")).toBeNull();
    expect(translateUiText("2026-12-07.json")).toBeNull();
    expect(translateUiText("Save the date for our party")).toBeNull();
    expect(translateUiText("")).toBeNull();
    expect(translateUiText("   ")).toBeNull();
  });

  it("translates every pattern example into Bulgarian", () => {
    for (const { example, attributeOnly } of UI_PATTERNS) {
      const result = translateUiText(example, attributeOnly);
      expect(result, example).not.toBeNull();
      expect(result, example).not.toBe(example);
      expect(translateUiText(result!, true), result!).toBeNull();
    }
  });

  it("translates the composed strings Tina builds", () => {
    expect(translateUiText("Дата на събитието (Newest First)")).toBe(
      "Дата на събитието, най-новите първо",
    );
    expect(translateUiText("Заглавие (Ascending)")).toBe("Заглавие, възходящо");
    // Labels that already end in brackets get no second pair.
    expect(translateUiText("Начален час (по избор) (Descending)")).toBe(
      "Начален час (по избор), низходящо",
    );
    expect(translateUiText("Back to Седмично меню", true)).toBe("Назад към „Седмично меню“");
    expect(translateUiText("Are you sure you want to delete 2026-12-07.json?")).toBe(
      "Наистина ли искате да изтриете 2026-12-07.json?",
    );
    expect(
      translateUiText(
        "Are you sure you want to delete banner.json? References to this document will also be deleted.",
      ),
    ).toBe(
      "Наистина ли искате да изтриете banner.json? Връзките към този запис също ще бъдат изтрити.",
    );
  });

  it("keeps attribute-only patterns out of visible text such as content titles", () => {
    expect(translateUiText("Back to school")).toBeNull();
    expect(translateUiText("Back to school", true)).toBe("Назад към „school“");
    expect(translateUiText("December 2026")).toBeNull();
  });

  it("translates the date picker", () => {
    expect(translateUiText("December")).toBe("Декември");
    expect(translateUiText("Su")).toBe("Нд");
    expect(translateUiText("Go to the Next Month")).toBe("Следващ месец");
    expect(translateUiText("Today, Monday, December 21st, 2026", true)).toBe(
      "Днес, понеделник, 21 декември 2026 г.",
    );
    expect(translateUiText("Wednesday, January 1st, 2025, selected", true)).toBe(
      "сряда, 1 януари 2025 г. (избрана)",
    );
    expect(translateUiText("December 2026", true)).toBe("декември 2026 г.");
  });

  it("translates relative times", () => {
    expect(translateUiText("4 days ago")).toBe("преди 4 дни");
    expect(translateUiText("about 1 hour ago")).toBe("преди около 1 час");
    expect(translateUiText("less than a minute ago")).toBe("преди по-малко от минута");
    expect(translateUiText("half a minute ago")).toBe("преди половин минута");
  });

  it("translates upload errors around file names", () => {
    expect(translateUiText("снимка.heic: Invalid file type, File too large.")).toBe(
      "снимка.heic: този вид файл не се поддържа, файлът е твърде голям.",
    );
  });
});

describe("reference picker headings", () => {
  it("match the collection labels in tina/config.ts", () => {
    const config = readFileSync(join(__dirname, "../tina/config.ts"), "utf8");
    const labels = new Map(
      [...config.matchAll(/name: "(\w+)",\s*label: "([^"]+)",\s*path: "content\//g)].map(
        ([, name, label]) => [name, label],
      ),
    );
    expect(labels.size).toBeGreaterThan(0);
    for (const [name, label] of Object.entries(REFERENCE_GROUP_HEADINGS)) {
      expect(labels.get(name), name).toBe(label);
    }
  });
});

describe("error and screen-reader texts", () => {
  it("says a missing record was not found", () => {
    expect(
      translateUiText(
        "[Error] GetDocument failed: Unable to fetch, errors: \n\tUnable to find record content/events/x.mdx",
      ),
    ).toBe("Записът не е намерен (може да е изтрит).");
  });

  it("translates the drag-and-drop instructions with their odd spacing", () => {
    const instructions =
      "\n    To pick up a draggable item, press the space bar.\n    While dragging, use the arrow keys to move the item.\n    Press space again to drop the item in its new position, or press escape to cancel.\n  ";
    expect(translateUiText(instructions)?.trim()).toMatch(/^За да преместите елемент/);
    expect(translateUiText("Draggable item 2 was dropped.")).toBe("Елементът е пуснат на новото място.");
    expect(translateUiText("Dragging was cancelled. Draggable item 2 was dropped.")).toBe(
      "Преместването е отменено.",
    );
  });
});
