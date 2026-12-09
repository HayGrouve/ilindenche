"use client";

import * as React from "react";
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

/**
 * Privacy-safe building map panel (zero cookies & zero Google Maps requests on initial load).
 * Displays a crisp static location card with a direct external Google Maps link
 * and an explicit opt-in click-to-load interactive map iframe.
 */
export function BuildingMapCard({ building }: BuildingMapCardProps) {
  const [mapLoaded, setMapLoaded] = React.useState(false);

  const embedUrl = React.useMemo(() => {
    const query = encodeURIComponent(
      `ДГ 52 Илинденче ${building.address}`
    );
    return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }, [building.address]);

  return (
    <div className="overflow-hidden rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)]">
      {mapLoaded ? (
        <div className="flex flex-col">
          <div className="relative aspect-[16/10] w-full bg-secondary">
            <iframe
              src={embedUrl}
              title={`Интерактивна карта за ${building.label} – ${building.address}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-white px-4 py-2.5 text-xs">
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
              className="inline-flex items-center gap-1 rounded-full border border-border bg-[var(--brand-soft)] px-3 py-1 font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <EyeSlashIcon weight="bold" className="size-3.5" aria-hidden="true" />
              Скрийте картата
            </button>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden p-5">
          {/* Subtle stylized street-grid background (pure CSS, zero external requests) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(26, 99, 64, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(26, 99, 64, 0.12) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-start gap-3">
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
                className="btn-pill-outline text-sm"
              >
                <MapTrifoldIcon weight="bold" className="size-4" aria-hidden="true" />
                Заредете интерактивна карта
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheckIcon
                weight="bold"
                className="size-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span>
                Картата се зарежда само след Ваше натискане, за да не се поставят
                бисквитки от трети страни.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
