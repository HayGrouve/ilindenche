import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  CameraIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import {
  formatBgDateLong,
  formatPhotoCountBg,
} from "@/components/editorial/format-bg-date";
import { Badge } from "@/components/ui/badge";
import { getAlbumBySlug, getAllAlbums } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllAlbums().map((album) => ({ slug: album.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const album = getAlbumBySlug(slug);

  if (!album) {
    return {
      title: "Албум – Галерия",
    };
  }

  return {
    title: `${album.title} – Галерия`,
    description:
      album.description ??
      `Албум „${album.title}“ в галерията на ДГ № 52 „Илинденче“ – София.`,
    alternates: {
      canonical: `/galeriya/${album.slug}`,
    },
  };
}

export default async function GalleryAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const album = getAlbumBySlug(slug);

  if (!album) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Галерия", href: "/galeriya" },
          { label: album.title },
        ]}
      />

      <header className="mb-8 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <time
            dateTime={album.date}
            className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1 text-sm font-semibold text-[var(--brand)] tabular-nums"
          >
            <CalendarBlankIcon
              weight="bold"
              className="size-4"
              aria-hidden="true"
            />
            {formatBgDateLong(album.date)}
          </time>

          <Badge
            variant="outline"
            className="h-auto gap-1.5 rounded-full border-border bg-white px-3.5 py-1 text-sm font-semibold text-foreground tabular-nums"
          >
            <CameraIcon
              weight="bold"
              className="size-4 text-[var(--brand)]"
              aria-hidden="true"
            />
            {formatPhotoCountBg(album.photos.length)}
          </Badge>
        </div>

        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          {album.title}
        </h1>

        {album.description ? (
          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
            {album.description}
          </p>
        ) : null}
      </header>

      <PhotoGallery
        photos={album.photos}
        fallbackTitle={album.title}
        emptyMessage="Снимките в този албум предстои да бъдат публикувани скоро."
      />

      <nav
        aria-label="Навигация към всички албуми"
        className="mt-10 border-t border-border pt-6"
      >
        <Link href="/galeriya" className="btn-pill-outline">
          <ArrowLeftIcon weight="bold" className="size-4" aria-hidden="true" />
          Всички албуми в Галерия
        </Link>
      </nav>
    </div>
  );
}
