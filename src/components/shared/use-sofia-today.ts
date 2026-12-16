"use client";

import * as React from "react";
import { getSofiaDateIso } from "@/lib/sofia-date";

/** Re-check the date when the tab comes back and once a minute (midnight). */
function subscribeToClock(onChange: () => void): () => void {
  const intervalId = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getLiveDate = (): string => getSofiaDateIso();
const getServerDate = (): string | null => null;

/**
 * Today's date (`YYYY-MM-DD`) in Europe/Sofia, read in the browser. The one
 * „днес“ for every date-dependent component.
 *
 * During the server render and hydration it returns `initialTodayIso` (the
 * date of that render) with `isLive: false`, so markup is deterministic and hydration
 * matches; right after hydration it switches to the live date with
 * `isLive: true` and keeps it current across midnight. Anything that claims
 * „днес“ in words should wait for `isLive`.
 */
export function useSofiaToday(initialTodayIso: string): {
  todayIso: string;
  isLive: boolean;
} {
  const liveIso = React.useSyncExternalStore(
    subscribeToClock,
    getLiveDate,
    getServerDate
  );
  return liveIso
    ? { todayIso: liveIso, isLive: true }
    : { todayIso: initialTodayIso, isLive: false };
}
