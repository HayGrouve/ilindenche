"use client";

import * as React from "react";
import Image from "next/image";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ImagesIcon,
  MagnifyingGlassPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { MediaPhoto } from "@/lib/types";
import { formatPhotoCountBg } from "./format-bg-date";

function clientFallbackAlt(
  photo: MediaPhoto,
  fallbackTitle: string,
  index: number
): string {
  const alt = photo.alt?.trim() || photo.caption?.trim();
  if (alt) return alt;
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
      <section className="card-dvor flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="inline-grid size-12 place-items-center rounded-full bg-secondary text-[var(--brand)]">
          <ImagesIcon weight="duotone" className="size-6" aria-hidden="true" />
        </span>
        <p className="max-w-md text-base text-muted-foreground">
          {emptyMessage}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label={heading ?? "Фотогалерия"}
      className="flex flex-col gap-4"
    >
      {heading ? (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {heading}
          </h2>
          <span className="text-sm font-medium text-muted-foreground tabular-nums">
            {formatPhotoCountBg(photos.length)}
          </span>
        </div>
      ) : null}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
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
                className="group relative block w-full overflow-hidden rounded-[var(--radius-md)] border border-border bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  <Image
                    src={photo.src}
                    alt={alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 bottom-2.5 inline-grid size-8 place-items-center rounded-full bg-[var(--brand-deep)]/80 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <MagnifyingGlassPlusIcon weight="bold" className="size-4" />
                  </span>
                </div>
                {photo.caption ? (
                  <span className="line-clamp-2 block px-3 py-2 text-xs leading-snug text-muted-foreground">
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
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#091c16]/92 p-4 backdrop-blur-xs sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeLightbox();
            }
          }}
        >
          {/* Top toolbar */}
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between gap-4 text-white">
            <p
              className="rounded-full bg-white/15 px-3.5 py-1 text-sm font-semibold tabular-nums"
              aria-live="polite"
            >
              Снимка {activeIndex + 1} от {photos.length}
            </p>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              aria-label="Затворете прегледа на снимката"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-[var(--brand-soft)]"
            >
              <XIcon weight="bold" className="size-4" aria-hidden="true" />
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
                className="inline-grid size-11 shrink-0 place-items-center rounded-full bg-white/95 text-foreground shadow-lg transition-colors hover:bg-[var(--brand-accent)]"
              >
                <CaretLeftIcon
                  weight="bold"
                  className="size-5"
                  aria-hidden="true"
                />
              </button>
            ) : null}

            <div className="relative h-[68vh] w-full overflow-hidden rounded-[var(--radius-md)] bg-black/25">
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
                className="inline-grid size-11 shrink-0 place-items-center rounded-full bg-white/95 text-foreground shadow-lg transition-colors hover:bg-[var(--brand-accent)]"
              >
                <CaretRightIcon
                  weight="bold"
                  className="size-5"
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </div>

          {/* Caption & keyboard hint */}
          <div className="mt-3 flex w-full max-w-4xl flex-col items-center gap-1 text-center text-white">
            <p className="text-sm leading-relaxed text-white/95 sm:text-base">
              {activePhoto.caption ??
                clientFallbackAlt(activePhoto, fallbackTitle, activeIndex)}
            </p>
            <p className="text-xs text-white/70">
              Използвайте стрелките наляво/надясно за смяна на снимка и клавиша
              Escape за затваряне.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
