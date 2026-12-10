import Image from "next/image";
import type { BuildingContact, BuildingId } from "@/lib/types";
import { NewWindowNote } from "./page-parts";

/** Self-hosted static OpenStreetMap previews, 800×450. */
const BUILDING_MAP_SRC: Readonly<Record<BuildingId, string>> = {
  "building-1": "/images/map-sgrada-1.png",
  "building-2": "/images/map-sgrada-2.png",
};

/** Frame shared by the static preview and the interactive map. */
export const MAP_FRAME =
  "relative aspect-[16/9] w-full overflow-hidden rounded-md border border-border bg-secondary";

export interface BuildingMapFigureProps {
  building: BuildingContact;
  /** Makes the preview a button (the contacts page loads the live map). */
  onActivate?: () => void;
  activateLabel?: string;
}

/**
 * Static map preview of a building with its „© OpenStreetMap“ caption.
 * The 800×450 source is capped below `md` so it is never upscaled.
 */
export function BuildingMapFigure({
  building,
  onActivate,
  activateLabel,
}: BuildingMapFigureProps) {
  const image = (
    <Image
      src={BUILDING_MAP_SRC[building.id]}
      alt={`Карта на местоположението на ${building.label} – ${building.address}`}
      fill
      sizes="(max-width: 768px) min(100vw, 576px), 552px"
      className="object-cover object-center"
    />
  );

  return (
    <figure className="max-w-xl md:max-w-none">
      <div className={MAP_FRAME}>
        {onActivate ? (
          <button
            type="button"
            onClick={onActivate}
            aria-label={activateLabel}
            className="relative block h-full w-full text-left focus-visible:outline-offset-[-3px]"
          >
            {image}
          </button>
        ) : (
          image
        )}
      </div>
      <figcaption className="mt-1.5 type-meta text-muted-foreground">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md underline decoration-1 underline-offset-2 hover:text-foreground"
        >
          © OpenStreetMap
          <NewWindowNote />
        </a>
      </figcaption>
    </figure>
  );
}
