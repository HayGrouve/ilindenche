"use client";

import * as React from "react";
import Image from "next/image";
import {
  ArrowSquareOutIcon,
  EyeSlashIcon,
  MapPinLineIcon,
  MapTrifoldIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import type { BuildingContact } from "@/lib/types";

export interface BuildingMapCardProps {
  building: BuildingContact;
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

/**
 * Privacy-safe building map panel (zero cookies & zero Google Maps requests on initial load).
 * Displays a self-hosted static OpenStreetMap preview immediately, with a direct external
 * Google Maps link and an explicit opt-in click-to-load interactive Google Maps iframe.
 */
export function BuildingMapCard({ building }: BuildingMapCardProps) {
  const [mapLoaded, setMapLoaded] = React.useState(false);
  const staticMap = STATIC_MAP_CONFIG[building.id];

  const embedUrl = React.useMemo(() => {
    const query = staticMap
      ? encodeURIComponent(staticMap.coords)
      : encodeURIComponent(`ДГ 52 Илинденче ${building.address}`);
    return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }, [building.address, staticMap]);

  return (
    <div className="overflow-hidden rounded-[var(--radius-sm)] border border-border bg-white">
      {mapLoaded ? (
        <div className="flex flex-col">
          <div className="relative aspect-[16/9] w-full bg-secondary">
            <iframe
              src={embedUrl}
              title={`Интерактивна карта за ${building.label} – ${building.address}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[var(--brand-soft)]/70 px-4 py-3 text-xs">
            <a
              href={building.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
            >
              Отворете в Google Maps
              <ArrowSquareOutIcon weight="bold" className="size-3.5" aria-hidden="true" />
              <span className="sr-only"> (отваря се в нов прозорец)</span>
            </a>
            <button
              type="button"
              onClick={() => setMapLoaded(false)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-3 py-1 font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <EyeSlashIcon weight="bold" className="size-3.5" aria-hidden="true" />
              Скрийте картата
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {staticMap ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--brand-soft)]">
              <button
                type="button"
                onClick={() => setMapLoaded(true)}
                aria-label={`Заредете интерактивна карта за ${building.label} – ${building.address}`}
                className="group relative block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--brand)]"
              >
                <Image
                  src={staticMap.src}
                  alt={`Карта на местоположението на ${building.label} – ${building.address}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="absolute right-2.5 bottom-2.5 z-10 rounded-full border border-border/80 bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-foreground shadow-xs transition-colors hover:bg-white hover:underline"
              >
                © OpenStreetMap
                <span className="sr-only"> (отваря се в нов прозорец)</span>
              </a>
            </div>
          ) : (
            <div className="flex items-start gap-3 bg-[var(--brand-soft)] p-5">
              <span className="inline-grid size-10 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-white shadow-xs">
                <MapPinLineIcon weight="bold" className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                  Местоположение · {building.district}
                </p>
                <p className="mt-0.5 text-sm leading-snug font-bold text-foreground">
                  {building.address}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-border bg-[var(--brand-soft)]/70 p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={building.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill text-sm"
              >
                <ArrowSquareOutIcon weight="bold" className="size-4" aria-hidden="true" />
                Отворете в Google Maps
                <span className="sr-only"> (отваря се в нов прозорец)</span>
              </a>
              <button
                type="button"
                onClick={() => setMapLoaded(true)}
                className="btn-pill-outline bg-white text-sm"
              >
                <MapTrifoldIcon weight="bold" className="size-4" aria-hidden="true" />
                Заредете интерактивна карта
              </button>
            </div>

            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheckIcon
                weight="bold"
                className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span>
                Интерактивната карта от Google Maps се зарежда само след Ваше
                натискане, за да не се поставят бисквитки от трети страни.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
