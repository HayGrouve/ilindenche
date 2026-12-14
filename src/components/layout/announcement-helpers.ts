import type { AnnouncementKind } from "@/lib/types";

/** Bold prefix before the banner text; also names the banner region. Kept
    here, not in lib/types, so the site-wide banner does not ship zod. */
export const ANNOUNCEMENT_KIND_LABELS: Readonly<
  Record<AnnouncementKind, string>
> = {
  urgent: "Извънредно съобщение",
  info: "Информация",
};

/** sessionStorage key prefix for a dismissed banner (per browser tab session). */
export const ANNOUNCEMENT_DISMISS_PREFIX = "ilindenche:announcement-dismissed:";

/** Short stable FNV-1a hash (hex) of a string; not for security. */
export function hashString(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Storage key for dismissing one banner. It changes whenever the notice text
 * or its link changes, so a new notice shows again after an old dismissal.
 */
export function getAnnouncementDismissKey(notice: {
  message: string;
  linkHref?: string;
  linkLabel?: string;
}): string {
  const fingerprint = [
    notice.message.trim(),
    notice.linkHref ?? "",
    notice.linkLabel ?? "",
  ].join("\u0000");
  return `${ANNOUNCEMENT_DISMISS_PREFIX}${hashString(fingerprint)}`;
}

/**
 * Whether a banner with an optional last day (`YYYY-MM-DD`, inclusive) is
 * still current on `todayIso` (Sofia calendar date).
 */
export function isAnnouncementCurrent(
  showUntil: string | undefined,
  todayIso: string
): boolean {
  return !showUntil || todayIso <= showUntil;
}
