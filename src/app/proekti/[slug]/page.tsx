import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  GraduationCapIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { EditorialProse } from "@/components/editorial/EditorialProse";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import { Badge } from "@/components/ui/badge";
import {
  getAllProjects,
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

  return {
    title: project.title,
    description: project.summary,
    alternates: {
      canonical: `/proekti/${project.slug}`,
    },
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Проекти", href: "/proekti" },
          { label: project.shortTitle ?? project.title },
        ]}
      />

      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {isActive ? (
              <Badge className="h-auto rounded-full bg-[var(--brand)] px-3.5 py-1 text-xs font-semibold text-white">
                Активен проект
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="h-auto rounded-full border-[#D6AF56] bg-[#FFF4D6] px-3.5 py-1 text-xs font-semibold text-foreground"
              >
                Архив
              </Badge>
            )}

            {project.period ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold text-foreground tabular-nums">
                <CalendarBlankIcon
                  weight="bold"
                  className="size-3.5 text-[var(--brand)]"
                  aria-hidden="true"
                />
                Период: {project.period} г.
              </span>
            ) : null}
          </div>

          <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
            {project.title}
          </h1>

          <p className="text-lg leading-relaxed text-muted-foreground">
            {project.summary}
          </p>

          {project.fundingSource ? (
            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-white px-4 py-3.5 text-sm text-foreground">
              <GraduationCapIcon
                weight="bold"
                className="mt-0.5 size-5 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <div>
                <span className="font-bold">Финансираща рамка: </span>
                <span className="text-muted-foreground">
                  {project.fundingSource}
                </span>
              </div>
            </div>
          ) : null}
        </header>

        {project.coverImage ? (
          <figure className="card-dvor overflow-hidden">
            <div className="relative aspect-[16/9] w-full bg-muted">
              <Image
                src={project.coverImage}
                alt={coverAlt}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
            <figcaption className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
              {coverAlt}
            </figcaption>
          </figure>
        ) : null}

        <div className="card-dvor p-6 sm:p-8">
          <EditorialProse content={project.body} />
        </div>

        {project.gallery.length > 0 ? (
          <PhotoGallery
            photos={project.gallery}
            fallbackTitle={project.title}
            heading="Снимки по проекта"
          />
        ) : null}

        <nav
          aria-label="Навигация към всички проекти"
          className="border-t border-border pt-6"
        >
          <Link href="/proekti" className="btn-pill-outline">
            <ArrowLeftIcon weight="bold" className="size-4" aria-hidden="true" />
            Всички проекти
          </Link>
        </nav>
      </article>
    </div>
  );
}
