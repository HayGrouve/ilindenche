import {
  UI_FRAGMENTS,
  UI_PATTERNS,
  UI_TEXT_ENTRIES,
} from "./dictionary";

const TEXT = new Map(UI_TEXT_ENTRIES);
const FRAGMENTS = new Map(UI_FRAGMENTS);

/**
 * Returns the Bulgarian for one piece of Tina's interface text, or `null`
 * when the text is not Tina's English (e.g. the kindergarten's own content,
 * or text that is already Bulgarian). Spaces around the text are kept.
 * `inAttribute` is true for aria-label, title, placeholder and alt values.
 */
export function translateUiText(raw: string, inAttribute = false): string | null {
  const fragment = FRAGMENTS.get(raw);
  if (fragment !== undefined) return fragment;

  const text = raw.trim();
  // Cheap exits: nothing to translate, or no Latin letters at all.
  if (text === "" || !/[A-Za-z]/.test(text)) return null;

  const start = raw.indexOf(text);
  const before = raw.slice(0, start);
  const after = raw.slice(start + text.length);

  const whole = TEXT.get(text);
  if (whole !== undefined) return before + whole + after;

  for (const { pattern, translate, attributeOnly } of UI_PATTERNS) {
    if (attributeOnly && !inAttribute) continue;
    const match = pattern.exec(text);
    if (match) {
      return before + translate(...match.slice(1).map((g) => g ?? "")) + after;
    }
  }
  return null;
}
