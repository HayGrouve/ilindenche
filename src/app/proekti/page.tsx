import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArchiveBoxIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  GraduationCapIcon,
  LeafIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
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

function ProjectCard({ project }: { project: Project }) {
  const isActive = project.status === "active";
  const coverAlt = resolveImageAlt(project.coverAlt, project.title);

  return (
    <article className="group card-dvor flex h-full flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md">
      <Link href={`/proekti/${project.slug}`} className="flex h-full flex-col">
        {project.coverImage ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
            <Image
              src={project.coverImage}
              alt={coverAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="relative flex items-center justify-between overflow-hidden border-b border-border bg-gradient-to-r from-[#e2efe6] via-[#edf5ef] to-[#f2f7f3] px-6 py-5"
          >
            <div className="flex items-center gap-3">
              <span className="inline-grid size-11 place-items-center rounded-full bg-white text-[var(--brand)] shadow-xs">
                {isActive ? (
                  <LeafIcon weight="duotone" className="size-6" />
                ) : (
                  <ArchiveBoxIcon weight="duotone" className="size-6" />
                )}
              </span>
              <span className="text-sm font-bold text-[var(--brand)]">
                {project.shortTitle ?? "Образователен проект"}
              </span>
            </div>
            {project.period ? (
              <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-foreground tabular-nums">
                {project.period} г.
              </span>
            ) : null}
          </div>
        )}

        <div className="flex flex-1 flex-col justify-between gap-4 p-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {isActive ? (
                <Badge className="h-auto rounded-full bg-[var(--brand)] px-3 py-0.5 text-xs font-semibold text-white">
                  Активен проект
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="h-auto rounded-full border-[#D6AF56] bg-[#FFF4D6] px-3 py-0.5 text-xs font-semibold text-foreground"
                >
                  Архив
                </Badge>
              )}

              {project.period && project.coverImage ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground tabular-nums">
                  <CalendarBlankIcon
                    weight="bold"
                    className="size-3.5 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  {project.period} г.
                </span>
              ) : null}
            </div>

            <h3 className="text-xl leading-snug font-bold tracking-tight text-foreground transition-colors group-hover:text-[var(--brand)]">
              {project.title}
            </h3>

            {project.fundingSource ? (
              <p className="inline-flex items-start gap-1.5 text-xs leading-relaxed font-medium text-muted-foreground">
                <GraduationCapIcon
                  weight="bold"
                  className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <span>{project.fundingSource}</span>
              </p>
            ) : null}

            <p className="text-sm leading-relaxed text-muted-foreground">
              {project.summary}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 border-t border-border pt-4 text-sm font-bold text-[var(--brand)] group-hover:underline">
            Подробности за проекта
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
}

export default function ProjectsPage() {
  const allProjects = getAllProjects();
  const activeProjects = allProjects.filter(
    (project) => project.status === "active"
  );
  const archivedProjects = allProjects.filter(
    (project) => project.status === "archived"
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Проекти" }]}
      />

      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          Проекти
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          Общински, национални и европейски образователни проекти, чрез които
          обогатяваме средата, подкрепата за децата и партньорството с
          родителите в ДГ № 52 „Илинденче“.
        </p>
      </header>

      <div className="flex flex-col gap-10">
        <section
          aria-labelledby="active-projects-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
            <h2
              id="active-projects-heading"
              className="text-2xl font-bold tracking-tight text-foreground"
            >
              Активни проекти
            </h2>
            <span className="text-sm font-semibold text-muted-foreground tabular-nums">
              {activeProjects.length}{" "}
              {activeProjects.length === 1 ? "проект" : "проекта"}
            </span>
          </div>

          {activeProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {activeProjects.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </div>
          ) : (
            <p className="card-dvor p-6 text-sm text-muted-foreground">
              В момента няма публикувани активни проекти.
            </p>
          )}
        </section>

        {archivedProjects.length > 0 ? (
          <section
            aria-labelledby="archived-projects-heading"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
              <h2
                id="archived-projects-heading"
                className="text-2xl font-bold tracking-tight text-foreground"
              >
                Архив
              </h2>
              <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                {archivedProjects.length}{" "}
                {archivedProjects.length === 1
                  ? "приключен проект"
                  : "приключени проекта"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {archivedProjects.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
