export type ClassifiedHref =
  | { kind: "internal"; href: string }
  | { kind: "hash"; href: string }
  | { kind: "external"; href: string }
  | { kind: "contact"; href: string }
  | { kind: "unsafe" };

// ASCII control characters (C0 + DEL) can be stripped by browsers before URL
// scheme parsing (e.g., `java\tscript:`), so reject any href containing them.
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

/**
 * Strictly classifies a user/CMS-authored href against an explicit allowlist:
 * - Same-origin single-slash relative paths (`/foo`, `/`) — rejects `//` and `/\`
 * - Same-page hash anchors (`#section`)
 * - External `http://` and `https://` URLs with a valid hostname
 * - Contact `mailto:` and `tel:` links with a non-empty target
 *
 * Everything else (`javascript:`, `data:`, `vbscript:`, protocol-relative URLs,
 * control-character obfuscations, bare relative paths) returns `{ kind: "unsafe" }`.
 */
export function classifySafeHref(raw: string): ClassifiedHref {
  if (typeof raw !== "string") {
    return { kind: "unsafe" };
  }

  if (CONTROL_CHAR_RE.test(raw)) {
    return { kind: "unsafe" };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: "unsafe" };
  }

  // Same-origin relative path: must start with a single `/` (never `//` or `/\`)
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
      return { kind: "unsafe" };
    }
    return { kind: "internal", href: trimmed };
  }

  // Same-page hash anchor
  if (trimmed.startsWith("#")) {
    return { kind: "hash", href: trimmed };
  }

  // External HTTP(S) URLs (require explicit `//` authority)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        parsed.hostname.length > 0
      ) {
        return { kind: "external", href: trimmed };
      }
    } catch {
      return { kind: "unsafe" };
    }
    return { kind: "unsafe" };
  }

  // Contact links: `mailto:` and `tel:`
  if (/^(?:mailto:|tel:)/i.test(trimmed)) {
    const colonIndex = trimmed.indexOf(":");
    const target = trimmed.slice(colonIndex + 1).trim();
    if (!target) {
      return { kind: "unsafe" };
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "mailto:" || parsed.protocol === "tel:") {
        return { kind: "contact", href: trimmed };
      }
    } catch {
      return { kind: "unsafe" };
    }
    return { kind: "unsafe" };
  }

  return { kind: "unsafe" };
}
