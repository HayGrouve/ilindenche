"use client";

import * as React from "react";
import type { AgeUnit } from "@/lib/types";
import {
  ZVENO_PARAM,
  readStoredMenuUnit,
  storeMenuUnit,
  unitFromZvenoParam,
  zvenoParamForUnit,
} from "./menu-helpers";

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
