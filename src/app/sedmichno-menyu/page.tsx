import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { getAllWeeklyMenus, getSiteSettings } from "@/lib/content";
import { WeeklyMenuView } from "@/components/menu/WeeklyMenuView";
import { getSofiaDateIso } from "@/components/menu/menu-helpers";

export const metadata: Metadata = {
  title: "Седмично меню",
  description:
    "Актуално седмично меню на ДГ № 52 „Илинденче“ – София за звено Детска градина (3–7 г.) и звено Ясла (1–3 г.), с отбелязване на алергени, PDF архив и версия за печат за табло.",
  alternates: {
    canonical: "/sedmichno-menyu",
  },
  openGraph: pageOpenGraph({ path: "/sedmichno-menyu" }),
};

export default function WeeklyMenuPage() {
  const menus = getAllWeeklyMenus();
  const siteSettings = getSiteSettings();
  // Build-time date is only the server fallback; the browser picks the week
  // (and the „днес“ day) from the live Sofia date.
  const initialTodayIso = getSofiaDateIso();

  return (
    <WeeklyMenuView
      menus={menus}
      siteSettings={siteSettings}
      initialTodayIso={initialTodayIso}
    />
  );
}
