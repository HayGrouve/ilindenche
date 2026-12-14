/**
 * Shared SEO helpers: canonical origin, page titles, Open Graph objects and
 * schema.org JSON-LD built only from facts in `content/`.
 *
 * Pure module (no Node-only imports) so it can be unit tested directly.
 */
import type { Metadata } from "next";
import type { SiteSettings } from "./types";

export const DEFAULT_SITE_URL = "https://ilindenche.net";

/** Canonical origin without a trailing slash, e.g. `https://ilindenche.net`. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL
).replace(/\/+$/, "");

export const SITE_NAME = "ДГ № 52 „Илинденче“ – София";
export const OG_LOCALE = "bg_BG";

/**
 * Site-wide share image: a static JPEG rendered by
 * `scripts/render-og-image.tsx` (`pnpm og:image`). One URL, no query string,
 * so every page, the layout and the JSON-LD point at the same file.
 */
export const DEFAULT_OG_IMAGE = {
  url: "/images/og-ilindenche.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "ДГ № 52 „Илинденче“ – София: двор и сграда на детската градина",
} as const;

/** The part of every name that already identifies the kindergarten. */
const KINDERGARTEN_NAME_MARKER = "Илинденче";

/** `"/sabitiya/x"` -> `"https://ilindenche.net/sabitiya/x"`; absolute URLs pass through. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

/**
 * Page title for content written by editors. The root layout appends
 * „ – ДГ № 52 „Илинденче“ – София“; when the title already names the
 * kindergarten, the suffix would repeat it, so the title is used as is.
 */
export function contentTitle(title: string): NonNullable<Metadata["title"]> {
  return title.includes(KINDERGARTEN_NAME_MARKER) ? { absolute: title } : title;
}

export interface ShareImage {
  url: string;
  alt: string;
}

/** First usable image: cover, then the first photo, else none. */
export function pickShareImage(
  coverImage: string | undefined,
  coverAlt: string,
  photos: ReadonlyArray<{ src: string; alt: string }> = []
): ShareImage | undefined {
  if (coverImage) {
    return { url: absoluteUrl(coverImage), alt: coverAlt };
  }
  const first = photos[0];
  return first ? { url: absoluteUrl(first.src), alt: first.alt } : undefined;
}

interface PageOpenGraphInput {
  /** Canonical path, e.g. `/sabitiya/den-na-deteto`. */
  path: string;
  title?: string;
  description?: string;
  image?: ShareImage;
  type?: "website" | "article";
  /** ISO date (`YYYY-MM-DD`) for articles. */
  publishedTime?: string;
}

/**
 * A complete page-level `openGraph` object. Next replaces (does not merge)
 * the layout's `openGraph`, so `siteName`, `locale` and the default image are
 * repeated here.
 */
export function pageOpenGraph({
  path,
  title,
  description,
  image,
  type = "website",
  publishedTime,
}: PageOpenGraphInput): NonNullable<Metadata["openGraph"]> {
  const images = [image ?? DEFAULT_OG_IMAGE];
  const common = {
    url: absoluteUrl(path),
    siteName: SITE_NAME,
    locale: OG_LOCALE,
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    images,
  };
  if (type === "article") {
    return {
      ...common,
      type: "article",
      ...(publishedTime ? { publishedTime } : {}),
    };
  }
  return { ...common, type: "website" };
}

export const TWITTER_LARGE_CARD = {
  card: "summary_large_image",
} as const satisfies NonNullable<Metadata["twitter"]>;

// ---------------------------------------------------------------------------
// schema.org JSON-LD
// ---------------------------------------------------------------------------

type JsonLdValue =
  | string
  | number
  | boolean
  | null
  | JsonLdValue[]
  | { [key: string]: JsonLdValue | undefined };

export type JsonLdObject = { [key: string]: JsonLdValue | undefined };

const BG_WEEKDAYS: ReadonlyArray<readonly [string, string]> = [
  ["понеделник", "Monday"],
  ["вторник", "Tuesday"],
  ["сряда", "Wednesday"],
  ["четвъртък", "Thursday"],
  ["петък", "Friday"],
  ["събота", "Saturday"],
  ["неделя", "Sunday"],
];

/**
 * Parses working hours written like „07:00 – 19:00 ч. (понеделник – петък)“
 * into an `OpeningHoursSpecification`. Returns `undefined` for anything it
 * does not recognise, so no guessed hours ever reach the markup.
 */
export function parseWorkingHours(text: string): JsonLdObject | undefined {
  const match = text.match(
    /(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})\s*ч?\.?\s*\(\s*([^\s–—-]+)\s*[–—-]\s*([^\s)]+)\s*\)/u
  );
  if (!match) return undefined;
  const [, oh, om, ch, cm, fromDay, toDay] = match;
  const days = BG_WEEKDAYS.map(([bg]) => bg);
  const from = days.indexOf(fromDay.toLowerCase());
  const to = days.indexOf(toDay.toLowerCase());
  if (from < 0 || to < 0 || to < from) return undefined;
  const pad = (value: string) => value.padStart(2, "0");
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: BG_WEEKDAYS.slice(from, to + 1).map(
      ([, en]) => `https://schema.org/${en}`
    ),
    opens: `${pad(oh)}:${om}`,
    closes: `${pad(ch)}:${cm}`,
  };
}

/**
 * Splits „ж.к. Света Троица, ул. „Пловдив“ № 25, гр. София 1309“ into a
 * `PostalAddress`. Unrecognised parts stay in `streetAddress`.
 */
export function parseBgAddress(address: string): JsonLdObject {
  const parts = address.split(/,\s*/u).map((part) => part.trim()).filter(Boolean);
  const cityIndex = parts.findIndex((part) => /^гр\.\s*/u.test(part));
  const result: JsonLdObject = { "@type": "PostalAddress" };
  if (cityIndex >= 0) {
    const city = parts[cityIndex].replace(/^гр\.\s*/u, "");
    const postal = city.match(/\s(\d{4})$/u);
    result.addressLocality = postal ? city.slice(0, postal.index).trim() : city;
    if (postal) result.postalCode = postal[1];
    parts.splice(cityIndex, 1);
  }
  result.streetAddress = parts.join(", ");
  result.addressCountry = "BG";
  return result;
}

type Building = SiteSettings["building1"];

function buildingPlace(building: Building, shortName: string): JsonLdObject {
  const hours = parseWorkingHours(building.workingHours);
  return {
    "@type": "Place",
    name: `${shortName} – ${building.label}`,
    address: parseBgAddress(building.address),
    telephone: building.phone,
    hasMap: building.mapsUrl,
    ...(hours ? { openingHoursSpecification: [hours] } : {}),
  };
}

/** `Preschool` for the whole kindergarten, with both buildings as locations. */
export function buildPreschoolJsonLd(settings: SiteSettings): JsonLdObject {
  const buildings = [settings.building1, settings.building2];
  const hours = parseWorkingHours(settings.workingHours);
  const phones = [...new Set(buildings.map((b) => b.phone).filter(Boolean))];
  return {
    "@context": "https://schema.org",
    "@type": "Preschool",
    "@id": `${SITE_URL}/#organization`,
    name: settings.kindergartenName,
    alternateName: settings.shortName,
    url: `${SITE_URL}/`,
    image: absoluteUrl(DEFAULT_OG_IMAGE.url),
    email: settings.email,
    telephone: phones[0],
    address: parseBgAddress(settings.building1.address),
    ...(hours ? { openingHoursSpecification: [hours] } : {}),
    location: buildings.map((building) =>
      buildingPlace(building, settings.shortName)
    ),
  };
}

interface ArticleJsonLdInput {
  path: string;
  title: string;
  description?: string;
  datePublished: string;
  image?: ShareImage;
  settings: SiteSettings;
}

/** `Article` for an event post (Събитие). */
export function buildArticleJsonLd({
  path,
  title,
  description,
  datePublished,
  image,
  settings,
}: ArticleJsonLdInput): JsonLdObject {
  const url = absoluteUrl(path);
  const organization = {
    "@type": "Preschool",
    "@id": `${SITE_URL}/#organization`,
    name: settings.kindergartenName,
    url: `${SITE_URL}/`,
  };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: title,
    ...(description ? { description } : {}),
    datePublished,
    inLanguage: "bg",
    image: [image?.url ?? absoluteUrl(DEFAULT_OG_IMAGE.url)],
    author: organization,
    publisher: organization,
  };
}

/** True when a Събитие (ISO date) is today or later in Sofia time. */
export function isUpcomingEvent(dateIso: string, todayIso: string): boolean {
  return dateIso >= todayIso;
}

/** UTC offset of Europe/Sofia on a given day, e.g. `+02:00` or `+03:00`. */
export function sofiaUtcOffset(dateIso: string): string {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Sofia",
    timeZoneName: "longOffset",
  })
    .formatToParts(new Date(`${dateIso}T12:00:00Z`))
    .find((part) => part.type === "timeZoneName")?.value;
  const match = name?.match(/GMT([+-]\d{2}:\d{2})/);
  return match ? match[1] : "+02:00";
}

/**
 * `startDate` for an Event: the date alone, or date and time with the Sofia
 * offset when the free-text time („17:00“, „от 10.30 ч.“) can be read.
 */
export function eventStartDate(dateIso: string, time?: string): string {
  const match = time?.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return dateIso;
  const [, hours, minutes] = match;
  if (Number(hours) > 23 || Number(minutes) > 59) return dateIso;
  return `${dateIso}T${hours.padStart(2, "0")}:${minutes}:00${sofiaUtcOffset(dateIso)}`;
}

interface EventJsonLdInput {
  path: string;
  title: string;
  description?: string;
  date: string;
  time?: string;
  /** The event's Сграда, when the editor chose one. */
  building?: Building;
  image?: ShareImage;
  settings: SiteSettings;
}

/**
 * `Event` for a Събитие still ahead at build time. The location is the
 * chosen Сграда; without one it is left out rather than guessed.
 */
export function buildEventJsonLd({
  path,
  title,
  description,
  date,
  time,
  building,
  image,
  settings,
}: EventJsonLdInput): JsonLdObject {
  const url = absoluteUrl(path);
  const organizer = {
    "@type": "Preschool",
    "@id": `${SITE_URL}/#organization`,
    name: settings.kindergartenName,
    url: `${SITE_URL}/`,
  };
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": `${url}#event`,
    url,
    name: title,
    ...(description ? { description } : {}),
    startDate: eventStartDate(date, time),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: "bg",
    image: [image?.url ?? absoluteUrl(DEFAULT_OG_IMAGE.url)],
    ...(building
      ? {
          location: {
            "@type": "Place",
            name: `${settings.shortName} – ${building.label}`,
            address: parseBgAddress(building.address),
          },
        }
      : {}),
    organizer,
  };
}
