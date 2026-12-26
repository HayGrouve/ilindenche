"use client";

import * as React from "react";
import { SiteImage } from "@/components/shared/SiteImage";
import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";
import { Dialog } from "radix-ui";
import { cn } from "@/lib/utils";
import { useSwipeDownToClose } from "./swipe-down";

export interface LightboxPhoto {
  src: string;
  alt: string;
  caption?: string;
  /** Already loaded thumbnail, shown until the full photo arrives. */
  thumbSrc?: string;
}

/** Round control that stays readable on the dark stage and on any photo. */
const CONTROL_CLASS =
  "absolute z-10 grid size-12 place-items-center rounded-pill bg-brand-deep/75 text-white ring-1 ring-white/25 backdrop-blur-sm transition-[background-color,color,transform,opacity] hover:bg-white hover:text-foreground motion-safe:active:scale-[0.95] group-data-swiping/stage:opacity-0 focus-visible:outline-white";

/** Everything around the photo steps aside while it is being swiped away. */
const HIDE_ON_SWIPE_CLASS =
  "transition-opacity duration-200 group-data-swiping/stage:opacity-0";

/** Is the point on the visible photo, not on the empty stage around it? */
function isPointOnPhoto(img: HTMLImageElement, x: number, y: number): boolean {
  if (!img.naturalWidth || !img.naturalHeight) return false;
  const box = img.getBoundingClientRect();
  // Same maths as `object-fit: contain`.
  const scale = Math.min(
    box.width / img.naturalWidth,
    box.height / img.naturalHeight
  );
  return (
    Math.abs(x - (box.left + box.width / 2)) <= (img.naturalWidth * scale) / 2 &&
    Math.abs(y - (box.top + box.height / 2)) <= (img.naturalHeight * scale) / 2
  );
}

/**
 * The stage: a native scroll-snap track, so phones get real swiping. Mounted
 * only while the dialog is open, hence `startIndex` is read once.
 */
function LightboxStage({
  photos,
  startIndex,
  backdropRef,
  onClose,
}: {
  photos: readonly LightboxPhoto[];
  startIndex: number;
  backdropRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
}) {
  const [activeIndex, setActiveIndex] = React.useState(startIndex);
  const trackRef = React.useRef<HTMLDivElement>(null);
  /** Slide a button or key is scrolling to; slides passed on the way are ignored. */
  const targetIndexRef = React.useRef<number | null>(null);
  const { isSwiping, isZoomed, swipeHandlers } = useSwipeDownToClose({
    targetRef: trackRef,
    backdropRef,
    onClose,
  });

  const count = photos.length;
  const hasMany = count > 1;
  const caption = photos[activeIndex]?.caption;

  React.useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = startIndex * track.clientWidth;
  }, [startIndex]);

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = slides.indexOf(entry.target);
          if (targetIndexRef.current !== null) {
            if (targetIndexRef.current !== index) continue;
            targetIndexRef.current = null;
          }
          setActiveIndex(index);
        }
      },
      { root: track, threshold: 0.6 }
    );
    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [count]);

  const step = (delta: 1 | -1) => {
    const track = trackRef.current;
    if (!track || !hasMany) return;
    const next = (activeIndex + delta + count) % count;
    // First <-> last jumps; sliding back through the whole set is dizzying.
    const wraps = Math.abs(next - activeIndex) > 1;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetIndexRef.current = next;
    setActiveIndex(next);
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: wraps || still ? "instant" : "smooth",
    });
  };

  const releaseTarget = () => {
    targetIndexRef.current = null;
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  };

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const img = event.currentTarget.querySelector("img");
    if (img && isPointOnPhoto(img, event.clientX, event.clientY)) return;
    onClose();
  };

  return (
    <div
      className="group/stage absolute inset-0"
      data-swiping={isSwiping || undefined}
      onKeyDown={handleKeyDown}
    >
      <Dialog.Close
        aria-label="Затворете прегледа на снимката"
        className={cn(CONTROL_CLASS, "top-4 right-4 sm:top-5 sm:right-5")}
      >
        <XIcon className="size-5" aria-hidden="true" />
      </Dialog.Close>

      <div
        ref={trackRef}
        tabIndex={-1}
        {...swipeHandlers}
        onPointerDown={(event) => {
          releaseTarget();
          swipeHandlers.onPointerDown(event);
        }}
        onWheel={releaseTarget}
        className={cn(
          "flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          // Sideways swipes scroll the track, downward ones close the viewer.
          !isZoomed && "touch-pan-x touch-pinch-zoom"
        )}
      >
        {photos.map((photo, index) => {
          const distance = Math.abs(index - activeIndex);
          const isNear = Math.min(distance, count - distance) <= 1;
          return (
            <div
              key={`${photo.src}-${index}`}
              aria-hidden={index !== activeIndex}
              onClick={handleStageClick}
              className="relative h-full w-full shrink-0 snap-center snap-always bg-contain bg-center bg-no-repeat"
              style={
                photo.thumbSrc
                  ? { backgroundImage: `url(${JSON.stringify(photo.thumbSrc)})` }
                  : undefined
              }
            >
              <SiteImage
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="100vw"
                loading={isNear ? "eager" : "lazy"}
                draggable={false}
                className="object-contain"
              />
            </div>
          );
        })}
      </div>

      {caption ? (
        <p
          className={cn(
            HIDE_ON_SWIPE_CLASS,
            "pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-photo-stage via-photo-stage/75 to-transparent px-5 pt-16 text-center text-white sm:px-24 sm:pb-6",
            hasMany ? "pb-22" : "pb-6"
          )}
        >
          <span className="mx-auto block max-w-[65ch] text-balance">
            {caption}
          </span>
        </p>
      ) : null}

      {/* Phones: arrows in the bottom corners, by the thumbs and clear of the
          photo. Wider screens: at mid-height, over the edges of the stage. */}
      {hasMany ? (
        <>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Предишна снимка"
            className={cn(
              CONTROL_CLASS,
              "bottom-5 left-4 sm:top-1/2 sm:bottom-auto sm:left-5 sm:-mt-6"
            )}
          >
            <CaretLeftIcon className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Следваща снимка"
            className={cn(
              CONTROL_CLASS,
              "right-4 bottom-5 sm:top-1/2 sm:right-5 sm:bottom-auto sm:-mt-6"
            )}
          >
            <CaretRightIcon className="size-5" aria-hidden="true" />
          </button>
          <p
            aria-live="polite"
            className={cn(
              HIDE_ON_SWIPE_CLASS,
              "pointer-events-none absolute bottom-7 left-1/2 z-10 -translate-x-1/2 rounded-pill bg-brand-deep/75 px-3.5 py-1 type-meta font-semibold whitespace-nowrap text-white tabular-nums sm:top-7 sm:bottom-auto sm:left-5 sm:translate-x-0"
            )}
          >
            <span className="sr-only">Снимка </span>
            {activeIndex + 1} от {count}
          </p>
        </>
      ) : null}
    </div>
  );
}

/**
 * Full-screen photo viewer. The photo gets the whole screen and the controls
 * float over it. Closes with ✕, Escape, a click anywhere off the photo, or a
 * swipe down.
 */
export function PhotoLightbox({
  photos,
  title,
  open,
  startIndex,
  onClose,
  onReturnFocus,
}: {
  photos: readonly LightboxPhoto[];
  title: string;
  open: boolean;
  startIndex: number;
  onClose: () => void;
  onReturnFocus: () => void;
}) {
  const backdropRef = React.useRef<HTMLDivElement>(null);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          ref={backdropRef}
          className="fixed inset-0 z-50 bg-photo-stage duration-200 motion-safe:data-closed:animate-out motion-safe:data-closed:fade-out-0 motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0"
        />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onReturnFocus();
          }}
          className="fixed inset-0 z-50 duration-200 outline-none motion-safe:data-closed:animate-out motion-safe:data-closed:fade-out-0 motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0 motion-safe:data-open:zoom-in-95"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <LightboxStage
            photos={photos}
            startIndex={startIndex}
            backdropRef={backdropRef}
            onClose={onClose}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
