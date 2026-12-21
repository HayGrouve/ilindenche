import { TINA_BUTTON_LABELS } from "../admin/i18n/labels";

/**
 * Tina's buttons as she sees them: tina/admin/i18n translates Tina's English
 * labels in the page. Messages that tell her which button to press use these
 * names, read from the translator's dictionary (tina/admin/i18n/labels.ts),
 * so they match the screen (tests/button-labels.test.ts checks them).
 */
export const BUTTON_LABELS = {
  /** „Save“ at the bottom of the form. */
  save: TINA_BUTTON_LABELS.save,
  /** „Reset“ next to it: drops the changes not yet saved. */
  reset: TINA_BUTTON_LABELS.reset,
  /** „Add File“ / „Create New“ above a list. */
  create: TINA_BUTTON_LABELS.newEntry,
  /** „Delete“ in a list row's ⋮ menu. */
  delete: TINA_BUTTON_LABELS.delete,
} as const;

/** The English text Tina renders for each button above. */
export const TINA_BUTTON_TEXT: Readonly<Record<keyof typeof BUTTON_LABELS, readonly string[]>> = {
  save: ["Save"],
  reset: ["Reset"],
  create: ["Add File", "Create New"],
  delete: ["Delete"],
};

/** „Запазване“ with the Bulgarian quotation marks, for use inside a message. */
export function quoted(label: keyof typeof BUTTON_LABELS): string {
  return `„${BUTTON_LABELS[label]}“`;
}
