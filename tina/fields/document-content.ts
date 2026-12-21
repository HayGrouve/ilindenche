/**
 * A Документ needs a PDF, an external address or a short explanation (an
 * information-only entry); the site refuses one with none of the three.
 */
export const DOCUMENT_CONTENT_MESSAGE =
  "Моля, качете PDF документ, въведете външен адрес или напишете кратко пояснение.";

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function hasDocumentContent(values: {
  description?: unknown;
  file?: unknown;
  externalUrl?: unknown;
}): boolean {
  return (
    hasText(values.description) ||
    hasText(values.file) ||
    hasText(values.externalUrl)
  );
}
