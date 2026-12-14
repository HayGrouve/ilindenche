"use client";

import * as React from "react";
import type { AgeUnit } from "@/lib/types";
import {
  ZVENO_PARAM,
  getSofiaDateIso,
  readStoredMenuUnit,
  storeMenuUnit,
  unitFromZvenoParam,
  zvenoParamForUnit,
} from "./menu-helpers";

/** Re-check the date when the tab comes back and once a minute (midnight). */
function subscribeToClock(onChange: () => void): () => void {
  const intervalId = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getServerDate = (): string | null => null;

/**
 * Today's date in Europe/Sofia, read in the browser.
 *
 * During the server render and hydration it returns `initialTodayIso` (the
 * build date) with `isLive: false`, so markup is deterministic; right after
 * hydration it switches to the live date with `isLive: true`. Anything that
 * claims „днес“ should wait for `isLive`.
 */
export function useSofiaToday(initialTodayIso: string): {
  todayIso: string;
  isLive: boolean;
} {
  const liveIso = React.useSyncExternalStore(
    subscribeToClock,
    getSofiaDateIso,
    getServerDate
  );
  return liveIso
    ? { todayIso: liveIso, isLive: true }
    : { todayIso: initialTodayIso, isLive: false };
}

/**
 * The selected Звено, starting from `kindergarten` on the server and, after
 * mount, from `?zveno=yasla|gradina` (when `syncUrl`) or the choice remembered
 * on this device. Changes are remembered in localStorage and, with `syncUrl`,
 * mirrored into the address bar so the link can be shared.
 */
export function useMenuUnit({ syncUrl }: { syncUrl: boolean }): {
  unit: AgeUnit;
  setUnit: (next: AgeUnit) => void;
} {
  const [unit, setUnitState] = React.useState<AgeUnit>("kindergarten");

  React.useEffect(() => {
    const fromUrl = syncUrl
      ? unitFromZvenoParam(
          new URLSearchParams(window.location.search).get(ZVENO_PARAM)
        )
      : null;
    if (fromUrl) {
      storeMenuUnit(fromUrl);
      setUnitState(fromUrl);
      return;
    }
    const stored = readStoredMenuUnit();
    if (stored) setUnitState(stored);
  }, [syncUrl]);

  const setUnit = React.useCallback(
    (next: AgeUnit) => {
      setUnitState(next);
      storeMenuUnit(next);
      if (syncUrl) {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set(ZVENO_PARAM, zvenoParamForUnit(next));
          window.history.replaceState(null, "", url);
        } catch {
          // The address bar simply keeps its old value.
        }
      }
    },
    [syncUrl]
  );

  return { unit, setUnit };
}
