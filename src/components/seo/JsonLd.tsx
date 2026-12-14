import { isUpcomingOn } from "@/components/editorial/event-schedule";
import { getSofiaDateIso } from "@/lib/sofia-date";
import { getSiteSettings } from "@/lib/content";
import {
  buildArticleJsonLd,
  buildEventJsonLd,
  buildPreschoolJsonLd,
  pickShareImage,
  type JsonLdObject,
} from "@/lib/seo";
import type { EventPost } from "@/lib/types";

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
export function EventPageJsonLd({ event }: { event: EventPost }) {
  const settings = getSiteSettings();
  const path = `/sabitiya/${event.slug}`;
  const image = pickShareImage(event.coverImage, event.coverAlt, event.gallery);
  if (isUpcomingOn(event.date, getSofiaDateIso())) {
    const building = [settings.building1, settings.building2].find(
      (candidate) => candidate.id === event.building
    );
    return (
      <JsonLd
        data={buildEventJsonLd({
          path,
          title: event.title,
          description: event.summary,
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
        title: event.title,
        description: event.summary,
        datePublished: event.date,
        image,
        settings,
      })}
    />
  );
}
