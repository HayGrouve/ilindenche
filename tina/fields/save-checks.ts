import { DOCUMENT_CONTENT_MESSAGE, hasDocumentContent } from "./document-content";
import { isBlankValue } from "./required-fields";

/**
 * Checks on Save beyond single required fields, per collection, in
 * Bulgarian. They run together with the required-field check, so she gets
 * one message with everything that is missing.
 */

export const EMPTY_MENU_MESSAGE =
  "Менюто е празно. Поставете таблицата от Word, попълнете ястията в „Дни от седмицата“ или качете PDF документ.";

export const ANNOUNCEMENT_WITHOUT_TEXT_MESSAGE =
  "Съобщението е включено, но няма текст. Напишете „Текст на съобщението“ или изключете „Показване на извънредното съобщение“.";

const MEAL_KEYS = [
  "breakfast",
  "lunchFirst",
  "lunchSecond",
  "lunchThird",
  "afternoonSnack",
] as const;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** A day with a dish, a 10:00 snack or a „closed“ note. */
function dayHasContent(day: unknown): boolean {
  const values = record(day);
  if (!isBlankValue(values.closedNote)) return true;
  return MEAL_KEYS.some((key) => {
    const meal = record(values[key]);
    return !isBlankValue(meal.text) || !isBlankValue(meal.snack10);
  });
}

/**
 * True for a menu with nothing for parents: no dish or closed day in any
 * day, and no PDF. Saving it would still claim the week on the site.
 */
export function isEmptyMenu(values: Record<string, unknown>): boolean {
  if (!isBlankValue(values.pdfKindergarten) || !isBlankValue(values.pdfNursery)) {
    return false;
  }
  const days = Array.isArray(values.days) ? values.days : [];
  return !days.some(dayHasContent);
}

/** The problems of one collection's values, beyond empty required fields. */
export function findSaveProblems(
  collection: string,
  values: Record<string, unknown>
): string[] {
  switch (collection) {
    case "menu":
      return isEmptyMenu(values) ? [EMPTY_MENU_MESSAGE] : [];
    case "officialDocument":
      return hasDocumentContent(values) ? [] : [DOCUMENT_CONTENT_MESSAGE];
    case "announcement":
      return values.active === true && isBlankValue(values.message)
        ? [ANNOUNCEMENT_WITHOUT_TEXT_MESSAGE]
        : [];
    default:
      return [];
  }
}
