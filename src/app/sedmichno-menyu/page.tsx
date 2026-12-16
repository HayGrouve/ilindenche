import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { getRecentWeeklyMenus, getSiteSettings } from "@/lib/content";
import { WeeklyMenuView } from "@/components/menu/WeeklyMenuView";
import { getSofiaDateIso } from "@/lib/sofia-date";

export const metadata: Metadata = {
  title: "Седмично меню",
  description:
    "Актуално седмично меню на ДГ № 52 „Илинденче“ – София за звено Детска градина (3–7 г.) и звено Ясла (1–3 г.), с отбелязване на алергени, PDF архив и версия за печат за табло.",
  alternates: {
    canonical: "/sedmichno-menyu",
  },
  openGraph: pageOpenGraph({ path: "/sedmichno-menyu" }),
};

/**
 * Rendered again at most every 5 minutes, so on Monday the cached page itself
 * moves to the new week without a deploy. The browser switches on its own at
 * 00:00 (`useSofiaToday`); this keeps the HTML right for everyone else. The
 * files it reads are listed in `outputFileTracingIncludes` (next.config.ts).
 */
export const revalidate = 300;

/** Finished weeks sent to the browser for the archive (older ones stay in Git). */
const ARCHIVE_WEEKS = 8;

export default function WeeklyMenuPage() {
  const siteSettings = getSiteSettings();
  // The date of this render is only the fallback; the browser picks the week
  // (and the „днес“ day) from the live Sofia date.
  const initialTodayIso = getSofiaDateIso();
  // This week and later ones, plus a bounded archive: each menu
  // is serialised into the page for the client view.
  const menus = getRecentWeeklyMenus(initialTodayIso, ARCHIVE_WEEKS);

  return (
    <WeeklyMenuView
      menus={menus}
      siteSettings={siteSettings}
      initialTodayIso={initialTodayIso}
    />
  );
}
