import { getSiteSettings } from "@/lib/content";
import {
  buildArticleJsonLd,
  buildPreschoolJsonLd,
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

/** `Article` for a Събитие page. */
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
  return (
    <JsonLd
      data={buildArticleJsonLd({
        path,
        title,
        description,
        datePublished,
        image: pickShareImage(coverImage, coverAlt, photos),
        settings: getSiteSettings(),
      })}
    />
  );
}
