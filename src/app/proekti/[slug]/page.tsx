import type { Metadata } from "next";
import {
  TWITTER_LARGE_CARD,
  contentTitle,
  pageOpenGraph,
  pickShareImage,
} from "@/lib/seo";
import { SiteImage } from "@/components/shared/SiteImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  FACT_TERM,
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { EditorialProse } from "@/components/editorial/EditorialProse";
import { EventCard } from "@/components/editorial/EventCard";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import { getEventPhotoSet } from "@/components/editorial/event-schedule";
import { toEventSummary } from "@/components/editorial/event-summary";
import { formatEventCountBg } from "@/components/editorial/format-bg-date";
import {
  getAllProjects,
  getEventsForProject,
  getProjectBySlug,
  resolveImageAlt,
} from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Проект",
    };
  }

  const path = `/proekti/${project.slug}`;
  return {
    title: contentTitle(project.title),
    description: project.summary,
    alternates: {
      canonical: path,
    },
    openGraph: pageOpenGraph({
      path,
      image: pickShareImage(
        project.coverImage,
        project.coverAlt,
        project.gallery
      ),
    }),
    twitter: TWITTER_LARGE_CARD,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const isActive = project.status === "active";
  const coverAlt = resolveImageAlt(project.coverAlt, project.title);
  const relatedEvents = getEventsForProject(project.slug).map(toEventSummary);
  // The cover is already shown above: do not repeat it in the photo set.
  const projectPhotos = getEventPhotoSet(project.gallery, project.coverImage);

  return (
    <article>
      <InnerPageBand>
        <PageHeader
          className="max-w-4xl"
          breadcrumbs={[
            { label: "За нас" },
            { label: "Проекти", href: "/proekti" },
            { label: project.title },
          ]}
          title={project.title}
          lead={project.summary}
        >
          <dl className="mt-8 grid grid-cols-1 items-baseline gap-x-8 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-y-3">
            <dt className={FACT_TERM}>Статус</dt>
            <dd className="mb-3 sm:mb-0">
              <span
                className={
                  isActive
                    ? "inline-flex items-center rounded-pill bg-mint-strong px-3 py-0.5 type-meta font-semibold text-brand"
                    : "inline-flex items-center rounded-pill bg-secondary px-3 py-0.5 type-meta font-semibold text-foreground"
                }
              >
                {isActive ? "Активен проект" : "Архив"}
              </span>
            </dd>
            {project.period ? (
              <>
                <dt className={FACT_TERM}>Период</dt>
                <dd className="mb-3 text-foreground tabular-nums sm:mb-0">
                  {project.period} г.
                </dd>
              </>
            ) : null}
            {project.fundingSource ? (
              <>
                <dt className={FACT_TERM}>Финансираща рамка</dt>
                <dd className="text-foreground">{project.fundingSource}</dd>
              </>
            ) : null}
          </dl>
        </PageHeader>
      </InnerPageBand>

      <div className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP}`}>
        {project.coverImage ? (
          <figure className="max-w-4xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-mint-strong shadow-soft">
              <SiteImage
                src={project.coverImage}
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
            project.coverImage
              ? "mt-10 border-t border-border pt-8 lg:mt-12 lg:pt-10"
              : "border-t border-border pt-8 lg:pt-10"
          }
        >
          <EditorialProse content={project.body} />
        </div>

        {projectPhotos.length > 0 ? (
          <div id="snimki" className="mt-14 scroll-mt-28 lg:mt-20">
            <PhotoGallery
              photos={projectPhotos}
              fallbackTitle={project.title}
              heading="Снимки по проекта"
            />
          </div>
        ) : null}

        {relatedEvents.length > 0 ? (
          <section
            aria-labelledby="related-events-heading"
            className="mt-14 lg:mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border pb-4">
              <h2 id="related-events-heading" className="section-heading">
                Свързани събития
              </h2>
              <span className="rounded-pill bg-tint-honey px-3 py-0.5 type-meta font-semibold text-foreground tabular-nums">
                {formatEventCountBg(relatedEvents.length)}
              </span>
            </div>
            <ul className="card-dvor mt-5 divide-y divide-border px-5 sm:px-8">
              {relatedEvents.map((event) => (
                <li key={event.slug}>
                  <EventCard event={event} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <nav
          aria-label="Навигация към всички проекти"
          className="mt-14 border-t border-border pt-6 lg:mt-20"
        >
          <Link href="/proekti" className="link-text">
            Всички проекти
          </Link>
        </nav>
      </div>
    </article>
  );
}
