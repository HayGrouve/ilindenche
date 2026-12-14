import type { Metadata } from "next";
import {
  TWITTER_LARGE_CARD,
  contentTitle,
  pageOpenGraph,
  pickShareImage,
} from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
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

  const path = `/galeriya/${album.slug}`;
  return {
    title: contentTitle(`${album.title} – Галерия`),
    description:
      album.description ??
      `Албум „${album.title}“ в галерията на ДГ № 52 „Илинденче“ – София.`,
    alternates: {
      canonical: path,
    },
    openGraph: pageOpenGraph({
      path,
      image: pickShareImage(album.coverImage, album.coverAlt, album.photos),
    }),
    twitter: TWITTER_LARGE_CARD,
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
    <div>
      <InnerPageBand>
        <PageHeader
          className="max-w-4xl"
          breadcrumbs={[
            { label: "Галерия", href: "/galeriya" },
            { label: album.title },
          ]}
          title={album.title}
          dateline={
            <>
              <time dateTime={album.date}>{formatBgDateLong(album.date)}</time>
              {album.photos.length > 0
                ? `, ${formatPhotoCountBg(album.photos.length)}`
                : null}
            </>
          }
          lead={album.description}
        />
      </InnerPageBand>

      <div className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP}`}>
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
    </div>
  );
}
