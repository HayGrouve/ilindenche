import { describe, expect, it } from "vitest";
import { TINA_BUTTON_LABELS } from "../tina/admin/i18n/labels";
import { translateUiText } from "../tina/admin/i18n/translate";

describe("TINA_BUTTON_LABELS", () => {
  it("names Tina's buttons as the translator shows them", () => {
    expect(TINA_BUTTON_LABELS).toMatchObject({
      save: "Запазване",
      reset: "Връщане към запазеното",
      newEntry: "Нов запис",
      delete: "Изтриване",
      cancel: "Отказ",
      upload: "Качване",
      mediaManager: "Снимки и файлове",
    });
    expect(TINA_BUTTON_LABELS.newEntry).toBe(translateUiText("Create New"));
    expect(TINA_BUTTON_LABELS.upload).toBe(translateUiText("Upload ")!.trim());
  });
});
