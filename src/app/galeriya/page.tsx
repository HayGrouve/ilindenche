import type * as React from "react";
import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { SiteImage } from "@/components/shared/SiteImage";
import Link from "next/link";
import { Reveal } from "@/components/home/Reveal";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import {
  formatBgDateLong,
  formatPhotoCountBg,
} from "@/components/editorial/format-bg-date";
import {
  buildGalleryEntries,
  GALLERY_KIND_LABELS,
} from "@/components/editorial/gallery-entries";
import { getAllAlbums, getAllEvents, getAllProjects } from "@/lib/content";

const KIND_PILL =
  "inline-flex items-center rounded-pill bg-mint-strong px-2.5 py-0.5 type-meta font-semibold text-brand";

export const metadata: Metadata = {
  title: "Галерия",
  description:
    "Албуми със снимки от празниците, творческите занимания и ежедневието на децата в ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/galeriya",
  },
  openGraph: pageOpenGraph({ path: "/galeriya" }),
};

export default function GalleryPage() {
  const entries = buildGalleryEntries(
    getAllEvents(),
    getAllAlbums(),
    getAllProjects()
  );
  // One or two entries read as wide rows (cover left, text right); from three
  // on they form a grid. Either way the page never looks half empty.
  const asRows = entries.length < 3;

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Галерия" }]}
          title="Галерия"
          lead="Снимки от събитията, проектите и албумите със споделени моменти от заниманията, празниците и творчеството на децата в ДГ № 52 „Илинденче“."
        >
          <p className="mt-4">
            <Link href="/sabitiya" className="link-text">
              Към Събития
            </Link>
          </p>
        </PageHeader>
      </InnerPageBand>

      <div className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP}`}>
        {entries.length === 0 ? (
          <section className="card-dvor p-6 sm:p-8">
            <h2 className="type-h3 font-bold text-foreground">
              Все още няма публикувани снимки
            </h2>
            <p className="mt-3 max-w-[65ch] text-foreground">
              Снимките от събитията и живота в детската градина ще бъдат
              публикувани тук скоро.
            </p>
          </section>
        ) : (
          <Reveal
            as="ul"
            className={
              asRows
                ? "flex flex-col gap-6 lg:gap-8"
                : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
            }
          >
            {entries.map((entry, index) => {
              const { coverSrc, coverAlt } = entry;

              return (
                <li
                  key={`${entry.kind}-${entry.slug}`}
                  className="reveal-item flex"
                  style={
                    { "--reveal-i": Math.min(index, 6) } as React.CSSProperties
                  }
                >
                  <article
                    className={
                      asRows
                        ? "card-dvor tile-press group relative grid w-full grid-cols-1 items-center gap-6 overflow-hidden p-4 sm:p-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8 lg:p-6"
                        : "card-dvor tile-press group relative flex w-full flex-col overflow-hidden p-3.5 sm:p-4"
                    }
                  >
                    {/* Solid mint block reserves the 4/3 frame with or without a cover */}
                    <div className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl bg-mint-strong">
                      {coverSrc ? (
                        <SiteImage
                          src={coverSrc}
                          alt={coverAlt}
                          fill
                          priority={index === 0}
                          sizes={
                            asRows
                              ? "(max-width: 768px) 100vw, 440px"
                              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          }
                          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.03]"
                        />
                      ) : (
                        <p className="px-4 text-center font-semibold text-foreground">
                          Албум в подготовка
                        </p>
                      )}
                    </div>

                    <div
                      className={
                        asRows
                          ? "min-w-0 px-1 pb-2 md:px-0 md:py-2 md:pr-2"
                          : "flex min-w-0 flex-1 flex-col px-1.5 pt-4 pb-1"
                      }
                    >
                      <h2 className="type-h3 font-bold text-foreground">
                        <Link
                          href={entry.href}
                          className="link-cover"
                        >
                          {entry.title}
                        </Link>
                      </h2>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className={KIND_PILL}>
                          {GALLERY_KIND_LABELS[entry.kind]}
                        </span>
                        {entry.date ? (
                          <time
                            dateTime={entry.date}
                            className="type-meta text-muted-foreground tabular-nums"
                          >
                            {formatBgDateLong(entry.date)}
                          </time>
                        ) : entry.period ? (
                          <span className="type-meta text-muted-foreground tabular-nums">
                            {entry.period} г.
                          </span>
                        ) : null}
                        {entry.photoCount > 0 ? (
                          <span className="inline-flex items-center rounded-pill bg-tint-honey px-2.5 py-0.5 type-meta font-semibold text-foreground tabular-nums">
                            {formatPhotoCountBg(entry.photoCount)}
                          </span>
                        ) : null}
                      </div>

                      {entry.description ? (
                        <p
                          className={
                            asRows
                              ? "mt-3 max-w-[60ch] text-foreground"
                              : "mt-3 line-clamp-3 text-foreground"
                          }
                        >
                          {entry.description}
                        </p>
                      ) : null}
                    </div>
                  </article>
                </li>
              );
            })}
          </Reveal>
        )}
      </div>
    </div>
  );
}
