/**
 * Messages that name a button must use the label she sees on screen, which is
 * Tina's English translated by tina/admin/i18n.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { translateUiText } from "../tina/admin/i18n/translate";
import { BUTTON_LABELS, TINA_BUTTON_TEXT } from "../tina/fields/button-labels";

describe("button names in messages", () => {
  it("match what the translator shows for Tina's buttons", () => {
    expect(translateUiText("Save")).toBe("Запазване");
    expect(translateUiText("Reset")).toBe("Връщане към запазеното");
    expect(translateUiText("Add File")).toBe("Нов запис");
    expect(translateUiText("Delete")).toBe("Изтриване");
    for (const [key, englishTexts] of Object.entries(TINA_BUTTON_TEXT)) {
      for (const english of englishTexts) {
        expect(translateUiText(english), english).toBe(
          BUTTON_LABELS[key as keyof typeof BUTTON_LABELS]
        );
      }
    }
  });

  it("never name an English button in the CMS's own text", () => {
    const english = Object.values(TINA_BUTTON_TEXT).flat().join("|");
    const quotedEnglish = new RegExp(`„(${english})“`);
    const root = path.join(__dirname, "..", "tina");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "__generated__" && entry.name !== "i18n") walk(full);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          fs.readFileSync(full, "utf8")
            .split("\n")
            .forEach((line, index) => {
              const code = line.trim();
              // Comments may talk about Tina's English UI.
              if (code.startsWith("*") || code.startsWith("//") || code.startsWith("/*")) return;
              if (quotedEnglish.test(line)) {
                offenders.push(`${path.relative(root, full)}:${index + 1}`);
              }
            });
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });
});
