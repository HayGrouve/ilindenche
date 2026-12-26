import { SiteImage } from "@/components/shared/SiteImage";
import { HandTapIcon } from "@phosphor-icons/react/dist/ssr";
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
  priority?: boolean;
}

/**
 * Static map preview of a building with its „© OpenStreetMap“ caption.
 * The 800×450 source is capped below `md` so it is never upscaled. With
 * `onActivate` the preview is a button and carries a small white badge that
 * says the live map loads on click (nothing from Google loads before).
 */
export function BuildingMapFigure({
  building,
  onActivate,
  activateLabel,
  priority = false,
}: BuildingMapFigureProps) {
  const image = (
    <SiteImage
      src={BUILDING_MAP_SRC[building.id]}
      alt={`Карта на местоположението на ${building.label} – ${building.address}`}
      fill
      priority={priority}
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
            className="group relative block h-full w-full text-left focus-visible:outline-offset-[-3px]"
          >
            <span className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]">
              {image}
            </span>
            <span
              aria-hidden="true"
              className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-pill border border-border bg-white px-3.5 py-1.5 type-meta font-semibold text-foreground shadow-soft"
            >
              <HandTapIcon className="size-5 shrink-0 text-brand" />
              Интерактивна карта
            </span>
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
