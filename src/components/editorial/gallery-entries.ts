import type { EventPost, GalleryAlbum, Project } from "@/lib/types";
import { getEventPhotoSet } from "./event-schedule";

export type GalleryEntryKind = "event" | "album" | "project";

/** Card label for each kind of photo set. */
export const GALLERY_KIND_LABELS: Readonly<Record<GalleryEntryKind, string>> = {
  event: "Събитие",
  album: "Албум",
  project: "Проект",
};

/**
 * One card on /galeriya: the photo set of a Събитие, a Проект or a
 * standalone Албум.
 */
export interface GalleryEntry {
  kind: GalleryEntryKind;
  slug: string;
  href: string;
  title: string;
  /** Събития and Албуми have a date; a Проект has a `period` instead. */
  date?: string;
  /** A Проект's period as written, e.g. „2024 – 2029“. */
  period?: string;
  description?: string;
  coverSrc?: string;
  coverAlt: string;
  photoCount: number;
}

/**
 * Галерия is derived from the content: every Събитие and every Проект with
 * its own photo set (linking to the photos on its page) plus every
 * standalone Албум. Dated entries come newest first, then the Проекти.
 * Staff never have to copy photos into an album.
 */
export function buildGalleryEntries(
  events: readonly EventPost[],
  albums: readonly GalleryAlbum[],
  projects: readonly Project[] = []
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

  for (const project of projects) {
    // Same photo set as the project page (the cover is shown above it).
    const photos = getEventPhotoSet(project.gallery, project.coverImage);
    if (photos.length === 0) continue;
    entries.push({
      kind: "project",
      slug: project.slug,
      href: `/proekti/${project.slug}#snimki`,
      title: project.title,
      period: project.period,
      description: project.summary,
      coverSrc: project.coverImage ?? photos[0]?.src,
      coverAlt: project.coverAlt,
      photoCount: photos.length,
    });
  }

  // Same order as /sabitiya: newest first, same-day entries by slug; the
  // undated Проекти follow, by slug.
  return entries.sort((a, b) => {
    if (a.date && b.date) {
      return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
    }
    if (a.date) return -1;
    if (b.date) return 1;
    return a.slug.localeCompare(b.slug);
  });
}
