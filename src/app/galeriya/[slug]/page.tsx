import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import {
  formatBgDateLong,
  formatPhotoCountBg,
} from "@/components/editorial/format-bg-date";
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
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Галерия", href: "/galeriya" },
          { label: album.title },
        ]}
      />

      <header className="mb-10 max-w-4xl lg:mb-14">
        <h1 className="type-h1 font-extrabold text-foreground">{album.title}</h1>
        <p className="mt-5 font-semibold text-foreground tabular-nums">
          <time dateTime={album.date}>{formatBgDateLong(album.date)}</time>
          {album.photos.length > 0
            ? `, ${formatPhotoCountBg(album.photos.length)}`
            : null}
        </p>
        {album.description ? (
          <p className="mt-4 max-w-[65ch] type-lead text-foreground">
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
        className="mt-14 border-t border-border pt-6 lg:mt-20"
      >
        <Link href="/galeriya" className="link-text">
          Всички албуми в Галерия
        </Link>
      </nav>
    </div>
  );
}
