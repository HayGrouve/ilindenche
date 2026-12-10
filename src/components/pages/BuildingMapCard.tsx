"use client";

import * as React from "react";
import { ArrowSquareOutIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import type { BuildingContact } from "@/lib/types";
import { BuildingMapFigure, MAP_FRAME } from "./BuildingMapFigure";
import { NewWindowNote } from "./page-parts";

export interface BuildingMapCardProps {
  building: BuildingContact;
  /** Building facts shown between the map and the map actions. */
  children?: React.ReactNode;
  priority?: boolean;
}

/** Exact coordinates for the interactive map, where known. */
const MAP_COORDS: Readonly<Record<string, string>> = {
  "building-1": "42.70962975255432,23.297513396594837",
  "building-2": "42.7160558,23.298845399999998",
};

/**
 * Privacy-safe building map (zero cookies & zero Google Maps requests on initial load).
 * Displays a self-hosted static OpenStreetMap preview immediately, with a direct external
 * Google Maps link and an explicit opt-in click-to-load interactive Google Maps iframe.
 * Layout: map, then `children` (the building facts), then the map actions.
 */
export function BuildingMapCard({
  building,
  children,
  priority = false,
}: BuildingMapCardProps) {
  const [mapLoaded, setMapLoaded] = React.useState(false);
  const coords = MAP_COORDS[building.id];

  const embedUrl = React.useMemo(() => {
    const query = encodeURIComponent(
      coords ?? `ДГ 52 Илинденче ${building.address}`
    );
    return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }, [building.address, coords]);

  return (
    <>
      {mapLoaded ? (
        <div className="max-w-xl md:max-w-none">
          <div className={MAP_FRAME}>
            <iframe
              src={embedUrl}
              title={`Интерактивна карта за ${building.label} – ${building.address}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
          {/* Holds the caption line of the static map so nothing below moves */}
          <p className="mt-1.5 type-meta" aria-hidden="true">
            &nbsp;
          </p>
        </div>
      ) : (
        <BuildingMapFigure
          building={building}
          onActivate={() => setMapLoaded(true)}
          activateLabel={`Заредете интерактивна карта за ${building.label} – ${building.address}`}
          priority={priority}
        />
      )}

      {children}

      {/* The toggle keeps its place in both states */}
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-1">
        <a
          href={building.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill"
        >
          <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
          Отворете в Google Maps
          <NewWindowNote />
        </a>
        <button
          type="button"
          onClick={() => setMapLoaded((loaded) => !loaded)}
          aria-expanded={mapLoaded}
          className="link-text"
        >
          {mapLoaded ? "Скрийте картата" : "Заредете интерактивна карта"}
        </button>
      </div>

      <p className="mt-4 flex items-start gap-2.5 rounded-md bg-brand-soft px-4 py-3 type-meta text-foreground">
        <ShieldCheckIcon
          className="mt-0.5 size-5 shrink-0 text-brand"
          aria-hidden="true"
        />
        <span className="max-w-[60ch]">
          Интерактивната карта от Google Maps се зарежда само след Ваше
          натискане, за да не се поставят бисквитки от трети страни.
        </span>
      </p>
    </>
  );
}
