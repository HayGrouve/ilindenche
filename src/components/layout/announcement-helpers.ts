import type { AnnouncementKind } from "@/lib/types";

/** Bold prefix before the banner text; also names the banner region. Kept
    here, not in lib/types, so the site-wide banner does not ship zod. */
export const ANNOUNCEMENT_KIND_LABELS: Readonly<
  Record<AnnouncementKind, string>
> = {
  urgent: "Извънредно съобщение",
  info: "Информация",
};

/** sessionStorage key prefix for a dismissed banner (per browser tab, until it is closed). */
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

/**
 * Inline script that runs while the page is still loading, right after the
 * banner's HTML (`previousElementSibling`): hides a banner whose last day has
 * passed since the build, or one this tab already closed, so it does not
 * flash before React takes over. The date check runs first and on its own,
 * so blocked storage still hides an expired banner; any other failure (old
 * browser) leaves the banner visible.
 */
export function getPreHydrationHideScript(
  dismissKey: string,
  showUntil?: string
): string {
  return `(function(){var b;try{b=document.currentScript.previousElementSibling}catch(e){return}try{var u=${JSON.stringify(
    showUntil ?? ""
  )};if(u){var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sofia",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),g=function(t){for(var i=0;i<p.length;i++)if(p[i].type===t)return p[i].value},d=g("year")+"-"+g("month")+"-"+g("day");if(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(d)&&d>u){b.hidden=true;return}}}catch(e){}try{if(window.sessionStorage.getItem(${JSON.stringify(
    dismissKey
  )})==="1")b.hidden=true}catch(e){}})()`;
}
