import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import {
  formatBgDateLong,
  formatPhotoCountBg,
} from "@/components/editorial/format-bg-date";
import { getAllAlbums, resolveImageAlt } from "@/lib/content";

export const metadata: Metadata = {
  title: "Галерия",
  description:
    "Албуми със снимки от празниците, творческите занимания и ежедневието на децата в ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/galeriya",
  },
};

export default function GalleryPage() {
  const albums = getAllAlbums();
  // One or two albums read as wide rows (cover left, text right); from three
  // on they form a grid. Either way the page never looks half empty.
  const asRows = albums.length < 3;

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader
        breadcrumbs={[{ label: "Галерия" }]}
        title="Галерия"
        lead="Разгледайте нашите албуми със споделени моменти от заниманията, празниците и творчеството на децата в ДГ № 52 „Илинденче“."
      >
        <p className="mt-4">
          <Link href="/sabitiya" className="link-text">
            Към Събития
          </Link>
        </p>
      </PageHeader>

      {albums.length === 0 ? (
        <section className={`${PAGE_BODY_GAP} border-t-2 border-foreground pt-8`}>
          <h2 className="type-h3 font-bold text-foreground">
            Все още няма публикувани албуми
          </h2>
          <p className="mt-3 max-w-[65ch] text-foreground">
            Новите албуми със снимки от живота в детската градина ще бъдат
            публикувани тук скоро.
          </p>
        </section>
      ) : (
        <ul
          className={
            asRows
              ? `${PAGE_BODY_GAP} divide-y divide-border border-t-2 border-foreground`
              : `${PAGE_BODY_GAP} grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3`
          }
        >
          {albums.map((album) => {
            const coverSrc = album.coverImage ?? album.photos[0]?.src;
            const coverAlt = resolveImageAlt(album.coverAlt, album.title);

            return (
              <li key={album.slug}>
                <article
                  className={
                    asRows
                      ? "relative grid grid-cols-1 items-center gap-x-12 gap-y-5 py-8 last:pb-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-10"
                      : "relative"
                  }
                >
                  {/* Solid mint block reserves the 4/3 frame with or without a cover */}
                  <div className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-md bg-mint-strong">
                    {coverSrc ? (
                      <Image
                        src={coverSrc}
                        alt={coverAlt}
                        fill
                        sizes={
                          asRows
                            ? "(max-width: 768px) 100vw, 440px"
                            : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        }
                        className="object-cover"
                      />
                    ) : (
                      <p className="px-4 text-center font-semibold text-foreground">
                        Албум в подготовка
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2
                      className={
                        asRows
                          ? "type-h3 font-bold text-foreground"
                          : "mt-4 type-h3 font-bold text-foreground"
                      }
                    >
                      <Link
                        href={`/galeriya/${album.slug}`}
                        className="link-cover"
                      >
                        {album.title}
                      </Link>
                    </h2>

                    <p className="mt-1.5 type-meta text-muted-foreground tabular-nums">
                      <time dateTime={album.date}>
                        {formatBgDateLong(album.date)}
                      </time>
                      {album.photos.length > 0
                        ? `, ${formatPhotoCountBg(album.photos.length)}`
                        : null}
                    </p>

                    {album.description ? (
                      <p
                        className={
                          asRows
                            ? "mt-3 max-w-[60ch] text-foreground"
                            : "mt-3 line-clamp-3 text-foreground"
                        }
                      >
                        {album.description}
                      </p>
                    ) : null}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
