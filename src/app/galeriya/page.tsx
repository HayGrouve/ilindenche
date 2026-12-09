import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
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

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Галерия" }]}
      />

      <header className="mb-10 lg:mb-14">
        <h1 className="type-h1 font-extrabold text-foreground">Галерия</h1>
        <p className="mt-5 max-w-[65ch] type-lead text-foreground">
          Разгледайте нашите албуми със споделени моменти от заниманията,
          празниците и творчеството на децата в ДГ № 52 „Илинденче“.
        </p>
        <p className="mt-4">
          <Link href="/sabitiya" className="link-text">
            Към Събития
          </Link>
        </p>
      </header>

      {albums.length === 0 ? (
        <section className="border-t-2 border-foreground pt-8">
          <h2 className="type-h3 font-bold text-foreground">
            Все още няма публикувани албуми
          </h2>
          <p className="mt-3 max-w-[65ch] text-foreground">
            Новите албуми със снимки от живота в детската градина ще бъдат
            публикувани тук скоро.
          </p>
        </section>
      ) : (
        <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => {
            const coverSrc = album.coverImage ?? album.photos[0]?.src;
            const coverAlt = resolveImageAlt(album.coverAlt, album.title);

            return (
              <li key={album.slug}>
                <article className="group relative">
                  {/* Solid mint block reserves the 4/3 frame with or without a cover */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-[var(--mint-strong)]">
                    {coverSrc ? (
                      <Image
                        src={coverSrc}
                        alt={coverAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    ) : null}
                  </div>

                  <h2 className="mt-4 type-h3 font-bold text-foreground">
                    <Link
                      href={`/galeriya/${album.slug}`}
                      className="rounded-sm decoration-[1.5px] underline-offset-4 transition-colors group-hover:text-[var(--brand)] group-hover:underline after:absolute after:inset-0"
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
                    <p className="mt-3 line-clamp-3 text-foreground">
                      {album.description}
                    </p>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
