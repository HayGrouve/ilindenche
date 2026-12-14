"use client";

import * as React from "react";
import Image from "next/image";
import {
  CaretLeftIcon,
  CaretRightIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { MediaPhoto } from "@/lib/types";
import { formatPhotoCountBg } from "./format-bg-date";

/**
 * Alt text: the editor's caption when there is one, otherwise a numbered
 * description (the automatic text is never shown as a visible caption).
 */
function clientFallbackAlt(
  photo: MediaPhoto,
  fallbackTitle: string,
  index: number
): string {
  const caption = photo.caption?.trim();
  if (caption) return caption;
  const title = fallbackTitle.trim();
  return title
    ? `Снимка ${index + 1} към „${title}“ – ДГ № 52 „Илинденче“`
    : `Снимка ${index + 1} от ДГ № 52 „Илинденче“ – София`;
}

export function PhotoGallery({
  photos,
  fallbackTitle,
  heading,
  emptyMessage,
}: {
  photos: readonly MediaPhoto[];
  fallbackTitle: string;
  heading?: string;
  emptyMessage?: string;
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const triggerRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const lastTriggerIndexRef = React.useRef<number | null>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  const isOpen = activeIndex !== null && photos.length > 0;
  const activePhoto =
    activeIndex !== null ? photos[activeIndex] ?? null : null;

  const openLightbox = React.useCallback((index: number) => {
    lastTriggerIndexRef.current = index;
    setActiveIndex(index);
  }, []);

  const closeLightbox = React.useCallback(() => {
    setActiveIndex(null);
    const triggerIndex = lastTriggerIndexRef.current;
    if (triggerIndex !== null) {
      window.requestAnimationFrame(() => {
        triggerRefs.current[triggerIndex]?.focus();
      });
    }
  }, []);

  const showPrev = React.useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || photos.length <= 1) return prev;
      return (prev - 1 + photos.length) % photos.length;
    });
  }, [photos.length]);

  const showNext = React.useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || photos.length <= 1) return prev;
      return (prev + 1) % photos.length;
    });
  }, [photos.length]);

  // Focus management + body scroll lock + keyboard navigation & focus trap
  React.useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPrev();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        showNext();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeLightbox, showPrev, showNext]);

  if (photos.length === 0) {
    if (!emptyMessage) {
      return null;
    }

    return (
      <p className="max-w-[65ch] rounded-2xl border border-border/80 bg-band-warm px-5 py-5 text-foreground sm:px-6">
        {emptyMessage}
      </p>
    );
  }

  const controlButton =
    "inline-grid size-11 shrink-0 place-items-center rounded-pill bg-white text-foreground shadow-soft transition-[background-color,transform] hover:bg-mint-strong motion-safe:active:scale-[0.97] focus-visible:outline-white";

  return (
    <section aria-label={heading ?? "Фотогалерия"}>
      {heading ? (
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border pb-4">
          <h2 className="section-heading">{heading}</h2>
          <span className="rounded-pill bg-tint-honey px-3 py-0.5 type-meta font-semibold text-foreground tabular-nums">
            {formatPhotoCountBg(photos.length)}
          </span>
        </div>
      ) : null}

      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-4">
        {photos.map((photo, index) => {
          const alt = clientFallbackAlt(photo, fallbackTitle, index);
          return (
            <li key={`${photo.src}-${index}`} className="min-w-0">
              <button
                ref={(el) => {
                  triggerRefs.current[index] = el;
                }}
                type="button"
                onClick={() => openLightbox(index)}
                aria-label={`Отворете снимка ${index + 1} от ${photos.length}: ${alt}`}
                className="group block w-full rounded-2xl text-left"
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-mint-strong shadow-soft">
                  <Image
                    src={photo.src}
                    alt={alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
                  />
                </span>
                {photo.caption ? (
                  <span className="mt-2 line-clamp-2 block type-meta text-muted-foreground">
                    {photo.caption}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      {isOpen && activePhoto && activeIndex !== null ? (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Преглед на снимка ${activeIndex + 1} от ${photos.length}`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-brand-deep/95 p-4 sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeLightbox();
            }
          }}
        >
          {/* Top toolbar */}
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between gap-4 text-white">
            <p className="font-semibold tabular-nums" aria-live="polite">
              Снимка {activeIndex + 1} от {photos.length}
            </p>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              aria-label="Затворете прегледа на снимката"
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-white px-5 py-2 font-semibold text-foreground shadow-soft transition-[background-color,transform] hover:bg-mint-strong motion-safe:active:scale-[0.97] focus-visible:outline-white"
            >
              <XIcon className="size-5" aria-hidden="true" />
              Затворете
            </button>
          </div>

          {/* Image stage with prev/next navigation */}
          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center gap-2 sm:gap-4">
            {photos.length > 1 ? (
              <button
                type="button"
                onClick={showPrev}
                aria-label="Предишна снимка"
                className={controlButton}
              >
                <CaretLeftIcon className="size-5" aria-hidden="true" />
              </button>
            ) : null}

            <div className="relative h-[68vh] min-w-0 flex-1 overflow-hidden rounded-2xl">
              <Image
                src={activePhoto.src}
                alt={clientFallbackAlt(activePhoto, fallbackTitle, activeIndex)}
                fill
                sizes="(max-width: 1280px) 90vw, 1024px"
                className="object-contain"
                priority
              />
            </div>

            {photos.length > 1 ? (
              <button
                type="button"
                onClick={showNext}
                aria-label="Следваща снимка"
                className={controlButton}
              >
                <CaretRightIcon className="size-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Caption & keyboard hint */}
          <div className="mt-3 flex w-full max-w-4xl flex-col items-center gap-1 text-center text-white">
            {activePhoto.caption?.trim() ? (
              <p>{activePhoto.caption}</p>
            ) : null}
            <p className="type-meta text-brand-deep-muted">
              Използвайте стрелките наляво/надясно за смяна на снимка и клавиша
              Escape за затваряне.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
