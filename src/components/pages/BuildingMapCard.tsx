"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import type { BuildingContact } from "@/lib/types";

export interface BuildingMapCardProps {
  building: BuildingContact;
  /** Building facts shown between the map and the map actions. */
  children?: React.ReactNode;
}

const STATIC_MAP_CONFIG: Record<string, { src: string; coords: string }> = {
  "building-1": {
    src: "/images/map-sgrada-1.png",
    coords: "42.70962975255432,23.297513396594837",
  },
  "building-2": {
    src: "/images/map-sgrada-2.png",
    coords: "42.7160558,23.298845399999998",
  },
};

const MAP_FRAME =
  "relative aspect-[16/9] w-full overflow-hidden rounded-md border border-border bg-secondary";

/**
 * Privacy-safe building map (zero cookies & zero Google Maps requests on initial load).
 * Displays a self-hosted static OpenStreetMap preview immediately, with a direct external
 * Google Maps link and an explicit opt-in click-to-load interactive Google Maps iframe.
 * Layout: map, then `children` (the building facts), then the map actions.
 */
export function BuildingMapCard({ building, children }: BuildingMapCardProps) {
  const [mapLoaded, setMapLoaded] = React.useState(false);
  const staticMap = STATIC_MAP_CONFIG[building.id];

  const embedUrl = React.useMemo(() => {
    const query = staticMap
      ? encodeURIComponent(staticMap.coords)
      : encodeURIComponent(`ДГ 52 Илинденче ${building.address}`);
    return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }, [building.address, staticMap]);

  return (
    <>
      {/* 800×450 source: capped below md so it is never upscaled */}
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
      ) : staticMap ? (
        <figure className="max-w-xl md:max-w-none">
          <div className={MAP_FRAME}>
            <button
              type="button"
              onClick={() => setMapLoaded(true)}
              aria-label={`Заредете интерактивна карта за ${building.label} – ${building.address}`}
              className="relative block h-full w-full text-left focus-visible:outline-offset-[-3px]"
            >
              <Image
                src={staticMap.src}
                alt={`Карта на местоположението на ${building.label} – ${building.address}`}
                fill
                sizes="(max-width: 768px) min(100vw, 576px), 552px"
                className="object-cover object-center"
              />
            </button>
          </div>
          <figcaption className="mt-1.5 type-meta text-muted-foreground">
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm underline decoration-1 underline-offset-2 hover:text-foreground"
            >
              © OpenStreetMap
              <span className="sr-only"> (отваря се в нов прозорец)</span>
            </a>
          </figcaption>
        </figure>
      ) : null}

      {children}

      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
        <a
          href={building.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill"
        >
          <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
          Отворете в Google Maps
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
        <button
          type="button"
          onClick={() => setMapLoaded((loaded) => !loaded)}
          aria-expanded={mapLoaded}
          className="link-text rounded-sm"
        >
          {mapLoaded ? "Скрийте картата" : "Заредете интерактивна карта"}
        </button>
      </div>

      <p className="mt-3 max-w-[60ch] type-meta text-muted-foreground">
        Интерактивната карта от Google Maps се зарежда само след Ваше
        натискане, за да не се поставят бисквитки от трети страни.
      </p>
    </>
  );
}
