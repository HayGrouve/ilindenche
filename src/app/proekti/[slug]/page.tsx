import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { EditorialProse } from "@/components/editorial/EditorialProse";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import {
  getAllProjects,
  getProjectBySlug,
  resolveImageAlt,
} from "@/lib/content";

const META_TERM = "type-meta text-muted-foreground sm:pt-0.5";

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
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Проекти", href: "/proekti" },
          { label: project.shortTitle ?? project.title },
        ]}
      />

      <article>
        <header className="max-w-4xl">
          <h1 className="type-h1 font-extrabold text-foreground">{project.title}</h1>

          <p className="mt-5 max-w-[65ch] type-lead text-foreground">
            {project.summary}
          </p>

          <dl className="mt-8 grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-y-3">
            <dt className={META_TERM}>Статус</dt>
            <dd className="mb-3 font-semibold text-foreground sm:mb-0">
              {isActive ? "Активен проект" : "Архив"}
            </dd>
            {project.period ? (
              <>
                <dt className={META_TERM}>Период</dt>
                <dd className="mb-3 text-foreground tabular-nums sm:mb-0">
                  {project.period} г.
                </dd>
              </>
            ) : null}
            {project.fundingSource ? (
              <>
                <dt className={META_TERM}>Финансираща рамка</dt>
                <dd className="text-foreground">{project.fundingSource}</dd>
              </>
            ) : null}
          </dl>
        </header>

        {project.coverImage ? (
          <figure className="mt-10 max-w-4xl lg:mt-12">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-[var(--mint-strong)]">
              <Image
                src={project.coverImage}
                alt={coverAlt}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
            <figcaption className="mt-2 type-meta text-muted-foreground">
              {coverAlt}
            </figcaption>
          </figure>
        ) : null}

        <div className="mt-10 border-t-2 border-foreground pt-8 lg:mt-12 lg:pt-10">
          <EditorialProse content={project.body} />
        </div>

        {project.gallery.length > 0 ? (
          <div className="mt-14 lg:mt-20">
            <PhotoGallery
              photos={project.gallery}
              fallbackTitle={project.title}
              heading="Снимки по проекта"
            />
          </div>
        ) : null}

        <nav
          aria-label="Навигация към всички проекти"
          className="mt-14 border-t border-border pt-6 lg:mt-20"
        >
          <Link href="/proekti" className="link-text">
            Всички проекти
          </Link>
        </nav>
      </article>
    </div>
  );
}
