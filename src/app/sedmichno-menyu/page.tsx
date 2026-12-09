import type { Metadata } from "next";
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
};

export default function WeeklyMenuPage() {
  const menus = getAllWeeklyMenus();
  const siteSettings = getSiteSettings();
  const activeMenu = menus[0] ?? null;
  const archivedMenus = menus.slice(1);
  const initialTodayIso = getSofiaDateIso();

  return (
    <WeeklyMenuView
      activeMenu={activeMenu}
      archivedMenus={archivedMenus}
      siteSettings={siteSettings}
      initialTodayIso={initialTodayIso}
    />
  );
}
