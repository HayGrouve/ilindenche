import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr";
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
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Събития", href: "/sabitiya" },
          { label: event.title },
        ]}
      />

      <article>
        <header className="max-w-4xl">
          <h1 className="type-h1 font-extrabold text-foreground">{event.title}</h1>
          <p className="mt-5 font-semibold text-foreground tabular-nums">
            <time dateTime={event.date}>{formatBgDateLong(event.date)}</time>
          </p>
          <p className="mt-4 max-w-[65ch] type-lead text-foreground">
            {event.summary}
          </p>
        </header>

        {event.coverImage ? (
          <figure className="mt-10 max-w-4xl lg:mt-12">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-[var(--mint-strong)]">
              <Image
                src={event.coverImage}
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
          <EditorialProse content={event.body} />
        </div>

        {attachedPdfs.length > 0 ? (
          <section
            aria-label="Документи към събитието"
            className="mt-12 max-w-4xl lg:mt-16"
          >
            <h2 className="type-h3 font-bold text-foreground">
              Приложени документи (PDF)
            </h2>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {attachedPdfs.map((pdf) => (
                <li
                  key={pdf.href}
                  className="flex flex-col gap-x-8 gap-y-3 py-4 sm:flex-row sm:items-center sm:justify-between"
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
                      — {pdf.label} (отваря се в нов прозорец)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {event.gallery.length > 0 ? (
          <div className="mt-14 lg:mt-20">
            <PhotoGallery
              photos={event.gallery}
              fallbackTitle={event.title}
              heading="Снимки от събитието"
            />
          </div>
        ) : null}

        <nav
          aria-label="Допълнителна навигация"
          className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-border pt-6 lg:mt-20"
        >
          <Link href="/sabitiya" className="link-text">
            Всички събития
          </Link>
          <Link href="/galeriya" className="link-text">
            Разгледайте Галерия
          </Link>
        </nav>
      </article>
    </div>
  );
}
