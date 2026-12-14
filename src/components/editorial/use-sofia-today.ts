"use client";

import * as React from "react";
import { getSofiaTodayInfo } from "@/components/pages/format-bg";

/**
 * Today's date (YYYY-MM-DD) in Europe/Sofia. The first render uses the date
 * the page was built with, so server HTML and hydration agree; the live date
 * replaces it right after mount, so a static page never goes stale.
 */
export function useSofiaToday(buildTodayIso: string): string {
  const [todayIso, setTodayIso] = React.useState(buildTodayIso);

  React.useEffect(() => {
    const live = getSofiaTodayInfo().isoDate;
    if (live !== buildTodayIso) {
      setTodayIso(live);
    }
  }, [buildTodayIso]);

  return todayIso;
}
