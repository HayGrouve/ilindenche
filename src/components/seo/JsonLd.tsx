import { getSofiaTodayInfo } from "@/components/pages/format-bg";
import { getEventBySlug, getSiteSettings } from "@/lib/content";
import {
  buildArticleJsonLd,
  buildEventJsonLd,
  buildPreschoolJsonLd,
  isUpcomingEvent,
  pickShareImage,
  type JsonLdObject,
} from "@/lib/seo";

/**
 * Serialises schema.org data into a `<script type="application/ld+json">`.
 * `<` is escaped so editor-written text can never close the script tag.
 */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({ data }: { data: JsonLdObject }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

/** The kindergarten as a `Preschool` with both buildings (home, Контакти). */
export function PreschoolJsonLd() {
  return <JsonLd data={buildPreschoolJsonLd(getSiteSettings())} />;
}

/**
 * schema.org data for a Събитие page: `Event` while its date is still ahead
 * (at build time, Sofia time), else `Article`. Pages are rebuilt on every
 * content change, so a past event turns into an `Article` with the next
 * deploy.
 */
export function ArticleJsonLd({
  path,
  title,
  description,
  datePublished,
  coverImage,
  coverAlt,
  photos,
}: {
  path: string;
  title: string;
  description?: string;
  datePublished: string;
  coverImage?: string;
  coverAlt: string;
  photos?: ReadonlyArray<{ src: string; alt: string }>;
}) {
  const settings = getSiteSettings();
  const image = pickShareImage(coverImage, coverAlt, photos);
  const slug = path.match(/^\/sabitiya\/([^/]+)$/)?.[1];
  const event = slug ? getEventBySlug(slug) : null;
  if (event && isUpcomingEvent(event.date, getSofiaTodayInfo().isoDate)) {
    const building = [settings.building1, settings.building2].find(
      (candidate) => candidate.id === event.building
    );
    return (
      <JsonLd
        data={buildEventJsonLd({
          path,
          title,
          description,
          date: event.date,
          time: event.time,
          building,
          image,
          settings,
        })}
      />
    );
  }
  return (
    <JsonLd
      data={buildArticleJsonLd({
        path,
        title,
        description,
        datePublished,
        image,
        settings,
      })}
    />
  );
}
