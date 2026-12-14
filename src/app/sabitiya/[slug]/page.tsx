import type { Metadata } from "next";
import { ArticleJsonLd } from "@/components/seo/JsonLd";
import {
  TWITTER_LARGE_CARD,
  contentTitle,
  pageOpenGraph,
  pickShareImage,
} from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CaretLeftIcon,
  CaretRightIcon,
  FilePdfIcon,
} from "@phosphor-icons/react/dist/ssr";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import {
  EditorialProse,
  extractAttachedPdfs,
} from "@/components/editorial/EditorialProse";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import {
  formatEventPlaceAndTime,
  getAdjacentEvents,
  getEventPhotoSet,
} from "@/components/editorial/event-schedule";
import { toEventSummary } from "@/components/editorial/event-summary";
import { formatBgDateLong } from "@/components/editorial/format-bg-date";
import {
  getAllEvents,
  getEventBySlug,
  getProjectBySlug,
  resolveImageAlt,
} from "@/lib/content";
import type { Project } from "@/lib/types";

const PROJECT_PILL =
  "inline-flex min-h-11 items-center rounded-pill bg-mint-strong px-4 py-1.5 type-meta font-semibold text-brand underline-offset-4 transition-colors hover:underline";
const NEIGHBOUR_CARD =
  "card-dvor tile-press group flex min-h-11 flex-col gap-1.5 p-5 sm:p-6";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllEvents().map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = getEventBySlug(slug);

  if (!event) {
    return {
      title: "Събитие",
    };
  }

  const path = `/sabitiya/${event.slug}`;
  return {
    title: contentTitle(event.title),
    description: event.summary,
    alternates: {
      canonical: path,
    },
    openGraph: pageOpenGraph({
      path,
      type: "article",
      publishedTime: event.date,
      image: pickShareImage(event.coverImage, event.coverAlt, event.gallery),
    }),
    twitter: TWITTER_LARGE_CARD,
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const attachedPdfs = extractAttachedPdfs(event.body);
  const coverAlt = resolveImageAlt(event.coverAlt, event.title);
  const photoSet = getEventPhotoSet(event.gallery, event.coverImage);
  const placeAndTime = formatEventPlaceAndTime(toEventSummary(event));
  const projects = event.projectSlugs
    .map((projectSlug) => getProjectBySlug(projectSlug))
    .filter((project): project is Project => project !== null);
  const { newer, older } = getAdjacentEvents(getAllEvents(), event.slug);

  return (
    <article>
      <ArticleJsonLd
        path={`/sabitiya/${event.slug}`}
        title={event.title}
        description={event.summary}
        datePublished={event.date}
        coverImage={event.coverImage}
        coverAlt={event.coverAlt}
        photos={event.gallery}
      />
      <InnerPageBand>
        <PageHeader
          className="max-w-4xl"
          breadcrumbs={[
            { label: "Събития", href: "/sabitiya" },
            { label: event.title },
          ]}
          title={event.title}
          dateline={
            <>
              <time dateTime={event.date}>{formatBgDateLong(event.date)}</time>
              {placeAndTime ? `, ${placeAndTime}` : null}
            </>
          }
          lead={event.summary}
        >
          {projects.length > 0 ? (
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="type-meta text-muted-foreground">
                {projects.length === 1 ? "Проект:" : "Проекти:"}
              </span>
              {projects.map((project) => (
                <Link
                  key={project.slug}
                  href={`/proekti/${project.slug}`}
                  className={PROJECT_PILL}
                >
                  {project.title}
                </Link>
              ))}
            </p>
          ) : null}
        </PageHeader>
      </InnerPageBand>

      <div className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP}`}>
        {event.coverImage ? (
          <figure className="max-w-4xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-mint-strong shadow-soft">
              <Image
                src={event.coverImage}
                alt={coverAlt}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
          </figure>
        ) : null}

        <div
          className={
            event.coverImage
              ? "mt-10 border-t border-border pt-8 lg:mt-12 lg:pt-10"
              : "border-t border-border pt-8 lg:pt-10"
          }
        >
          <EditorialProse content={event.body} />
        </div>

        {attachedPdfs.length > 0 ? (
          <section
            aria-label="Документи към събитието"
            className="card-dvor mt-12 max-w-4xl p-6 sm:p-7 lg:mt-16"
          >
            <h2 className="type-h3 font-bold text-foreground">
              Приложени документи (PDF)
            </h2>
            <ul className="mt-4 divide-y divide-border">
              {attachedPdfs.map((pdf) => (
                <li
                  key={pdf.href}
                  className="flex flex-col gap-x-8 gap-y-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-semibold text-foreground">
                    {pdf.label}
                  </span>
                  <a
                    href={pdf.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill-outline shrink-0 self-start whitespace-nowrap sm:self-auto"
                  >
                    <FilePdfIcon className="size-5 shrink-0" aria-hidden="true" />
                    Отворете PDF
                    <span className="sr-only">
                      {" "}
                      ({pdf.label}, отваря се в нов прозорец)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {photoSet.length > 0 ? (
          <div id="snimki" className="mt-14 scroll-mt-28 lg:mt-20">
            <PhotoGallery
              photos={photoSet}
              fallbackTitle={event.title}
              heading="Снимки от събитието"
            />
          </div>
        ) : null}

        {newer || older ? (
          <nav
            aria-label="Други събития"
            className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:mt-20"
          >
            {older ? (
              <Link href={`/sabitiya/${older.slug}`} className={NEIGHBOUR_CARD}>
                <span className="inline-flex items-center gap-1.5 type-meta font-semibold text-brand">
                  <CaretLeftIcon className="size-4 shrink-0" aria-hidden="true" />
                  По-старо събитие
                </span>
                <span className="font-bold text-foreground group-hover:underline">
                  {older.title}
                </span>
                <span className="type-meta text-muted-foreground tabular-nums">
                  {formatBgDateLong(older.date)}
                </span>
              </Link>
            ) : (
              <span aria-hidden="true" className="hidden sm:block" />
            )}
            {newer ? (
              <Link
                href={`/sabitiya/${newer.slug}`}
                className={`${NEIGHBOUR_CARD} sm:items-end sm:text-right`}
              >
                <span className="inline-flex items-center gap-1.5 type-meta font-semibold text-brand">
                  По-ново събитие
                  <CaretRightIcon className="size-4 shrink-0" aria-hidden="true" />
                </span>
                <span className="font-bold text-foreground group-hover:underline">
                  {newer.title}
                </span>
                <span className="type-meta text-muted-foreground tabular-nums">
                  {formatBgDateLong(newer.date)}
                </span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        <nav
          aria-label="Допълнителна навигация"
          className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-border pt-6 lg:mt-14"
        >
          <Link href="/sabitiya" className="link-text">
            Всички събития
          </Link>
          <Link href="/galeriya" className="link-text">
            Разгледайте Галерия
          </Link>
        </nav>
      </div>
    </article>
  );
}
