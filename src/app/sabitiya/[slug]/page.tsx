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
import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr";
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
            <time dateTime={event.date}>{formatBgDateLong(event.date)}</time>
          }
          lead={event.summary}
        />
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
            <figcaption className="mt-2.5 type-meta text-muted-foreground">
              {coverAlt}
            </figcaption>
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
      </div>
    </article>
  );
}
