import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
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
};

const META_TERM = "type-meta text-muted-foreground";

/** A project as a two-column row: title and facts left, summary right. */
function ProjectRow({ project }: { project: Project }) {
  const coverAlt = resolveImageAlt(project.coverAlt, project.title);

  return (
    <article className="relative grid grid-cols-1 gap-x-12 gap-y-5 py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-10">
      <div className="min-w-0">
        <h3 className="type-h3 font-bold text-foreground">
          <Link
            href={`/proekti/${project.slug}`}
            className="link-cover"
          >
            {project.title}
          </Link>
        </h3>

        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          <dt className={META_TERM}>Статус</dt>
          <dd className="type-meta text-foreground">
            {project.status === "active" ? "Активен проект" : "Архив"}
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
          <div className="relative mb-5 aspect-[16/9] w-full max-w-md overflow-hidden rounded-md bg-mint-strong">
            <Image
              src={project.coverImage}
              alt={coverAlt}
              fill
              sizes="(max-width: 768px) 100vw, 448px"
              className="object-cover"
            />
          </div>
        ) : null}
        <p className="max-w-[65ch] text-foreground">{project.summary}</p>
      </div>
    </article>
  );
}

const GROUP_HEADER =
  "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-2 border-foreground pb-4";
const GROUP_COUNT = "type-meta text-muted-foreground tabular-nums";

export default function ProjectsPage() {
  const allProjects = getAllProjects();
  const activeProjects = allProjects.filter(
    (project) => project.status === "active"
  );
  const archivedProjects = allProjects.filter(
    (project) => project.status === "archived"
  );

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader
        breadcrumbs={[{ label: "Проекти" }]}
        title="Проекти"
        lead="Общински, национални и европейски образователни проекти, чрез които обогатяваме средата, подкрепата за децата и партньорството с родителите в ДГ № 52 „Илинденче“."
      />

      <div className={`${PAGE_BODY_GAP} flex flex-col gap-14 lg:gap-20`}>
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
            <ul className="divide-y divide-border">
              {activeProjects.map((project) => (
                <li key={project.slug} className="last:[&>article]:pb-0">
                  <ProjectRow project={project} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 max-w-[65ch] text-foreground">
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

            <ul className="divide-y divide-border">
              {archivedProjects.map((project) => (
                <li key={project.slug} className="last:[&>article]:pb-0">
                  <ProjectRow project={project} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
