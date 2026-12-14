/**
 * Bulgarian phone numbers written inside running text: „+359 2 426 37 77“,
 * „0884 801 576“. A leading `+359` or `0`, then 7–10 digits that may be
 * separated by single spaces, non-breaking spaces or hyphens. Times
 * („08:30“) and years do not match.
 */
const PHONE_IN_TEXT = /(?:\+359[  ]?|\b0)\d(?:[  -]?\d){6,9}\b/gu;

export type PhoneTextPart =
  | { kind: "text"; value: string }
  | { kind: "phone"; value: string };

/** Splits text into plain parts and phone-number parts (in order). */
export function splitPhoneNumbers(text: string): PhoneTextPart[] {
  const parts: PhoneTextPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(PHONE_IN_TEXT)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push({ kind: "text", value: text.slice(lastIndex, start) });
    }
    parts.push({ kind: "phone", value: match[0] });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ kind: "text", value: text.slice(lastIndex) });
  }
  return parts;
}
