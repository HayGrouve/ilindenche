"use client";

import * as React from "react";
import { SiteImage } from "@/components/shared/SiteImage";
import type { MediaPhoto } from "@/lib/types";
import { formatPhotoCountBg } from "./format-bg-date";
import { PhotoLightbox, type LightboxPhoto } from "./PhotoLightbox";

/** Address the thumbnail shows now, or nothing when it could not be loaded. */
function getThumbSrc(button: HTMLButtonElement | null): string | undefined {
  const img = button?.querySelector("img");
  if (!img || (img.complete && img.naturalWidth === 0)) return undefined;
  return img.currentSrc || undefined;
}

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
  const [lightbox, setLightbox] = React.useState<{
    open: boolean;
    startIndex: number;
    photos: LightboxPhoto[];
  }>({ open: false, startIndex: 0, photos: [] });
  const triggerRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const openLightbox = (startIndex: number) => {
    setLightbox({
      open: true,
      startIndex,
      photos: photos.map((photo, index) => ({
        src: photo.src,
        alt: clientFallbackAlt(photo, fallbackTitle, index),
        caption: photo.caption?.trim() || undefined,
        thumbSrc: getThumbSrc(triggerRefs.current[index]),
      })),
    });
  };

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
                  <SiteImage
                    src={photo.src}
                    // A visible caption would only repeat the alt text; the
                    // button's label names the photo either way.
                    alt={photo.caption?.trim() ? "" : alt}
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

      <PhotoLightbox
        photos={lightbox.photos}
        title={`Преглед на снимки: ${fallbackTitle}`}
        open={lightbox.open}
        startIndex={lightbox.startIndex}
        onClose={() => setLightbox((prev) => ({ ...prev, open: false }))}
        onReturnFocus={() => triggerRefs.current[lightbox.startIndex]?.focus()}
      />
    </section>
  );
}
