/**
 * Tina's buttons as she sees them: tina/admin/i18n translates Tina's English
 * labels in the page. Messages that tell her which button to press use these
 * names, so they match the screen (tests/button-labels.test.ts checks them
 * against the translator).
 */
export const BUTTON_LABELS = {
  /** „Save“ at the bottom of the form. */
  save: "Запазване",
  /** „Reset“ next to it: drops the changes not yet saved. */
  reset: "Връщане към запазеното",
  /** „Add File“ / „Create New“ above a list. */
  create: "Нов запис",
  /** „Delete“ in a list row's ⋮ menu. */
  delete: "Изтриване",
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
