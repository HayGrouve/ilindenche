import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  CameraIcon,
  ImagesIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import {
  formatBgDateLong,
  formatPhotoCountBg,
} from "@/components/editorial/format-bg-date";
import { Badge } from "@/components/ui/badge";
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Галерия" }]}
      />

      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
            Галерия
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            Разгледайте нашите албуми със споделени моменти от заниманията,
            празниците и творчеството на децата в ДГ № 52 „Илинденче“.
          </p>
        </div>

        <Link href="/sabitiya" className="btn-pill-outline self-start sm:self-end">
          Към Събития
          <ArrowRightIcon weight="bold" className="size-4" aria-hidden="true" />
        </Link>
      </header>

      {albums.length === 0 ? (
        <section className="card-dvor flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="inline-grid size-12 place-items-center rounded-full bg-secondary text-[var(--brand)]">
            <ImagesIcon
              weight="duotone"
              className="size-6"
              aria-hidden="true"
            />
          </span>
          <h2 className="text-lg font-bold text-foreground">
            Все още няма публикувани албуми
          </h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Новите албуми със снимки от живота в детската градина ще бъдат
            публикувани тук скоро.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => {
            const coverSrc = album.coverImage ?? album.photos[0]?.src;
            const coverAlt = resolveImageAlt(album.coverAlt, album.title);

            return (
              <article
                key={album.slug}
                className="group card-dvor flex h-full flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md"
              >
                <Link
                  href={`/galeriya/${album.slug}`}
                  className="flex h-full flex-col"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                    {coverSrc ? (
                      <Image
                        src={coverSrc}
                        alt={coverAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#e2efe6] via-[#edf5ef] to-[#d5e7db] p-6 text-center"
                      >
                        <div className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-[var(--brand)]/8" />
                        <div className="pointer-events-none absolute -bottom-8 -left-8 size-32 rounded-full bg-[var(--brand-accent)]/18" />
                        <span className="relative mb-2.5 inline-grid size-12 place-items-center rounded-full bg-white text-[var(--brand)] shadow-xs">
                          <ImagesIcon weight="duotone" className="size-6" />
                        </span>
                        <span className="relative text-xs font-semibold text-muted-foreground">
                          Албум в подготовка
                        </span>
                      </div>
                    )}

                    <Badge
                      variant="secondary"
                      className="absolute right-3 bottom-3 h-auto gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs tabular-nums"
                    >
                      <CameraIcon
                        weight="bold"
                        className="size-3.5 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                      {formatPhotoCountBg(album.photos.length)}
                    </Badge>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="flex flex-col gap-2">
                      <time
                        dateTime={album.date}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground tabular-nums"
                      >
                        <CalendarBlankIcon
                          weight="bold"
                          className="size-3.5 text-[var(--brand)]"
                          aria-hidden="true"
                        />
                        {formatBgDateLong(album.date)}
                      </time>

                      <h2 className="text-lg leading-snug font-bold tracking-tight text-foreground transition-colors group-hover:text-[var(--brand)]">
                        {album.title}
                      </h2>

                      {album.description ? (
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {album.description}
                        </p>
                      ) : null}
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] group-hover:underline">
                      Отворете албума
                      <ArrowRightIcon
                        weight="bold"
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
