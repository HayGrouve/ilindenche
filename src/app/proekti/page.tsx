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
import { getAllProjects, resolveImageAlt } from "@/lib/content";
import type { Project } from "@/lib/types";

export const metadata: Metadata = {
  title: "Проекти",
  description:
    "Активни и приключени общински, национални и европейски образователни проекти, в които участва ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/proekti",
  },
  openGraph: pageOpenGraph({ path: "/proekti" }),
};

const META_TERM = "type-meta text-muted-foreground";
const STATUS_ACTIVE_PILL =
  "inline-flex items-center rounded-pill bg-mint-strong px-3 py-0.5 type-meta font-semibold text-brand";
const STATUS_ARCHIVED_PILL =
  "inline-flex items-center rounded-pill bg-secondary px-3 py-0.5 type-meta font-semibold text-foreground";

/** A project as a two-column courtyard card: title and facts left, cover and summary right. */
function ProjectRow({
  project,
  priority = false,
}: {
  project: Project;
  priority?: boolean;
}) {
  const coverAlt = resolveImageAlt(project.coverAlt, project.title);
  const isActive = project.status === "active";

  return (
    <article className="card-dvor tile-press group relative grid grid-cols-1 gap-x-10 gap-y-6 p-6 sm:p-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="min-w-0">
        <h3 className="type-h3 font-bold text-foreground">
          <Link href={`/proekti/${project.slug}`} className="link-cover">
            {project.title}
          </Link>
        </h3>

        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
          <dt className={META_TERM}>Статус</dt>
          <dd>
            <span className={isActive ? STATUS_ACTIVE_PILL : STATUS_ARCHIVED_PILL}>
              {isActive ? "Активен проект" : "Архив"}
            </span>
          </dd>
          {project.period ? (
            <>
              <dt className={META_TERM}>Период</dt>
              <dd className="type-meta text-foreground tabular-nums">
                {project.period} г.
              </dd>
            </>
          ) : null}
          {project.fundingSource ? (
            <>
              <dt className={META_TERM}>Финансиране</dt>
              <dd className="type-meta text-foreground">
                {project.fundingSource}
              </dd>
            </>
          ) : null}
        </dl>
      </div>

      <div className="min-w-0">
        {project.coverImage ? (
          <div className="relative mb-5 aspect-[16/9] w-full max-w-md overflow-hidden rounded-2xl bg-mint-strong shadow-soft">
            <SiteImage
              src={project.coverImage}
              alt={coverAlt}
              fill
              priority={priority}
              sizes="(max-width: 768px) 100vw, 448px"
              className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.03]"
            />
          </div>
        ) : null}
        <p className="max-w-[65ch] text-foreground">{project.summary}</p>
      </div>
    </article>
  );
}

const GROUP_HEADER =
  "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border pb-4";
const GROUP_COUNT =
  "rounded-pill bg-tint-honey px-3 py-0.5 type-meta font-semibold text-foreground tabular-nums";

export default function ProjectsPage() {
  const allProjects = getAllProjects();
  const activeProjects = allProjects.filter(
    (project) => project.status === "active"
  );
  const archivedProjects = allProjects.filter(
    (project) => project.status === "archived"
  );

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "За нас" }, { label: "Проекти" }]}
          title="Проекти"
          lead="Общински, национални и европейски образователни проекти, чрез които обогатяваме средата, подкрепата за децата и партньорството с родителите в ДГ № 52 „Илинденче“."
        />
      </InnerPageBand>

      <div
        className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP} flex flex-col gap-14 lg:gap-20`}
      >
        <section aria-labelledby="active-projects-heading">
          <div className={GROUP_HEADER}>
            <h2 id="active-projects-heading" className="section-heading">
              Активни проекти
            </h2>
            <span className={GROUP_COUNT}>
              {activeProjects.length}{" "}
              {activeProjects.length === 1 ? "проект" : "проекта"}
            </span>
          </div>

          {activeProjects.length > 0 ? (
            <Reveal as="ul" className="mt-6 flex flex-col gap-6">
              {activeProjects.map((project, index) => (
                <li
                  key={project.slug}
                  className="reveal-item"
                  style={
                    { "--reveal-i": Math.min(index, 6) } as React.CSSProperties
                  }
                >
                  <ProjectRow project={project} priority={index === 0} />
                </li>
              ))}
            </Reveal>
          ) : (
            <p className="card-dvor mt-6 max-w-[65ch] p-6 text-foreground sm:p-8">
              В момента няма публикувани активни проекти.
            </p>
          )}
        </section>

        {archivedProjects.length > 0 ? (
          <section aria-labelledby="archived-projects-heading">
            <div className={GROUP_HEADER}>
              <h2 id="archived-projects-heading" className="section-heading">
                Архив
              </h2>
              <span className={GROUP_COUNT}>
                {archivedProjects.length}{" "}
                {archivedProjects.length === 1
                  ? "приключен проект"
                  : "приключени проекта"}
              </span>
            </div>

            <Reveal as="ul" className="mt-6 flex flex-col gap-6">
              {archivedProjects.map((project, index) => (
                <li
                  key={project.slug}
                  className="reveal-item"
                  style={
                    { "--reveal-i": Math.min(index, 6) } as React.CSSProperties
                  }
                >
                  <ProjectRow project={project} priority={index === 0} />
                </li>
              ))}
            </Reveal>
          </section>
        ) : null}
      </div>
    </div>
  );
}
