import { UI_FRAGMENTS, UI_TEXT_ENTRIES } from "./dictionary";

/**
 * The Bulgarian names of Tina's buttons as the editor sees them, for our own
 * messages ("натиснете „Запазване“"). Read from the translator's dictionary,
 * so a wording change there shows up here too. No DOM access: safe to
 * import in Node and in tests.
 */
function bulgarianFor(english: string): string {
  // Some buttons are only in the dictionary with their icon spacing ("Upload ").
  const entry =
    UI_TEXT_ENTRIES.find(([key]) => key === english) ??
    UI_FRAGMENTS.find(([key]) => key.trim() === english);
  if (!entry) throw new Error(`No Bulgarian for Tina's "${english}"`);
  return entry[1].trim();
}

export const TINA_BUTTON_LABELS = {
  /** Form footer "Save". */
  save: bulgarianFor("Save"),
  /** Form footer "Reset" and its dialog. */
  reset: bulgarianFor("Reset"),
  /** List "Add File" / "Create New". */
  newEntry: bulgarianFor("Add File"),
  /** Row menu and dialogs "Delete". */
  delete: bulgarianFor("Delete"),
  /** Row menu "Duplicate". */
  duplicate: bulgarianFor("Duplicate"),
  /** Dialogs "Cancel". */
  cancel: bulgarianFor("Cancel"),
  /** Media manager "Upload". */
  upload: bulgarianFor("Upload"),
  /** Media manager "Insert" (puts the chosen file into the field). */
  insert: bulgarianFor("Insert"),
  /** The media manager itself ("Media Manager"). */
  mediaManager: bulgarianFor("Media Manager"),
} as const;
