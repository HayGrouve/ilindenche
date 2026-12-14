import type { EventPost, GalleryAlbum } from "@/lib/types";
import { getEventPhotoSet } from "./event-schedule";

/** One card on /galeriya: the photo set of a Събитие or a standalone Албум. */
export interface GalleryEntry {
  kind: "event" | "album";
  slug: string;
  href: string;
  title: string;
  date: string;
  description?: string;
  coverSrc?: string;
  coverAlt: string;
  photoCount: number;
}

/**
 * Галерия is derived from the content: every Събитие with its own photo set
 * (linking to the photos on the event page) plus every standalone Албум,
 * newest first. Staff never have to copy photos into an album.
 */
export function buildGalleryEntries(
  events: readonly EventPost[],
  albums: readonly GalleryAlbum[]
): GalleryEntry[] {
  const entries: GalleryEntry[] = [];

  for (const event of events) {
    const photos = getEventPhotoSet(event.gallery, event.coverImage);
    if (photos.length === 0) continue;
    entries.push({
      kind: "event",
      slug: event.slug,
      href: `/sabitiya/${event.slug}#snimki`,
      title: event.title,
      date: event.date,
      description: event.summary,
      coverSrc: event.coverImage ?? photos[0]?.src,
      coverAlt: event.coverAlt,
      photoCount: photos.length,
    });
  }

  for (const album of albums) {
    entries.push({
      kind: "album",
      slug: album.slug,
      href: `/galeriya/${album.slug}`,
      title: album.title,
      date: album.date,
      description: album.description,
      coverSrc: album.coverImage ?? album.photos[0]?.src,
      coverAlt: album.coverAlt,
      photoCount: album.photos.length,
    });
  }

  // Same order as /sabitiya: newest first, same-day entries by slug.
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
  );
}
