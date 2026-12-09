import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  FilePdfIcon,
  ImagesIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import {
  EditorialProse,
  extractAttachedPdfs,
} from "@/components/editorial/EditorialProse";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import { formatBgDateLong } from "@/components/editorial/format-bg-date";
import { getAllEvents, getEventBySlug, resolveImageAlt } from "@/lib/content";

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

  return {
    title: event.title,
    description: event.summary,
    alternates: {
      canonical: `/sabitiya/${event.slug}`,
    },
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Събития", href: "/sabitiya" },
          { label: event.title },
        ]}
      />

      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <time
            dateTime={event.date}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1 text-sm font-semibold text-[var(--brand)] tabular-nums"
          >
            <CalendarBlankIcon
              weight="bold"
              className="size-4"
              aria-hidden="true"
            />
            {formatBgDateLong(event.date)}
          </time>

          <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
            {event.title}
          </h1>

          <p className="text-lg leading-relaxed text-muted-foreground">
            {event.summary}
          </p>
        </header>

        {event.coverImage ? (
          <figure className="card-dvor overflow-hidden">
            <div className="relative aspect-[16/9] w-full bg-muted">
              <Image
                src={event.coverImage}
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
          <EditorialProse content={event.body} />
        </div>

        {attachedPdfs.length > 0 ? (
          <section
            aria-label="Документи към събитието"
            className="card-dvor flex flex-col gap-3 p-5 sm:p-6"
          >
            <h2 className="text-base font-bold text-foreground">
              Приложени документи (PDF)
            </h2>
            <ul className="divide-y divide-border">
              {attachedPdfs.map((pdf) => (
                <li
                  key={pdf.href}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm font-semibold text-foreground">
                    {pdf.label}
                  </span>
                  <a
                    href={pdf.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill self-start text-sm sm:self-auto"
                  >
                    <FilePdfIcon
                      weight="bold"
                      className="size-4"
                      aria-hidden="true"
                    />
                    Отворете PDF
                    <span className="sr-only">
                      {" "}
                      — {pdf.label} (отваря се в нов прозорец)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {event.gallery.length > 0 ? (
          <PhotoGallery
            photos={event.gallery}
            fallbackTitle={event.title}
            heading="Снимки от събитието"
          />
        ) : null}

        <nav
          aria-label="Допълнителна навигация"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
        >
          <Link href="/sabitiya" className="btn-pill-outline">
            <ArrowLeftIcon weight="bold" className="size-4" aria-hidden="true" />
            Всички събития
          </Link>
          <Link href="/galeriya" className="btn-pill-outline">
            <ImagesIcon weight="bold" className="size-4" aria-hidden="true" />
            Разгледайте Галерия
          </Link>
        </nav>
      </article>
    </div>
  );
}
