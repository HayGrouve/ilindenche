import type { MetadataRoute } from "next";
import {
  getAllAlbums,
  getAllDocuments,
  getAllEvents,
  getAllGroups,
  getAllProjects,
  getStaticPageBySlug,
} from "./content";
import { latestDate } from "./git-dates";
import { SITE_URL } from "./seo";
import { DOCUMENT_CATEGORIES } from "./types";

type ChangeFrequency = NonNullable<
  MetadataRoute.Sitemap[number]["changeFrequency"]
>;

interface StaticRoute {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  /** Repo-relative content files or folders the page is built from. */
  sources?: readonly string[];
  /** `content/pages/<slug>` backing the page (its `updatedAt` is the fallback date). */
  page?: string;
}

/**
 * Canonical static routes. Pages backed by `content/pages/<slug>.mdx` name
 * that slug; `tests/sitemap.test.ts` fails when a route in `src/app` or a
 * file in `content/pages` is missing here.
 */
export const STATIC_ROUTES: readonly StaticRoute[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0, sources: ["content"] },
  {
    path: "/sedmichno-menyu",
    changeFrequency: "weekly",
    priority: 0.95,
    sources: ["content/menus"],
  },
  {
    path: "/sabitiya",
    changeFrequency: "weekly",
    priority: 0.9,
    sources: ["content/events"],
  },
  {
    path: "/dokumenti",
    changeFrequency: "weekly",
    priority: 0.9,
    sources: ["content/documents"],
  },
  {
    path: "/kontakti",
    changeFrequency: "monthly",
    priority: 0.9,
    sources: ["content/settings/site.json"],
  },
  { path: "/za-roditelite/priem", changeFrequency: "monthly", priority: 0.85, page: "priem" },
  {
    path: "/za-roditelite/dokumenti-pri-postapvane",
    changeFrequency: "monthly",
    priority: 0.8,
    page: "dokumenti-pri-postapvane",
  },
  {
    path: "/za-roditelite/otsastviya",
    changeFrequency: "monthly",
    priority: 0.8,
    page: "otsastviya",
  },
  {
    path: "/za-roditelite/dopalnitelni-deynosti",
    changeFrequency: "monthly",
    priority: 0.75,
    page: "dopalnitelni-deynosti",
  },
  {
    path: "/za-roditelite/eplr",
    changeFrequency: "yearly",
    priority: 0.75,
    page: "eplr",
  },
  {
    path: "/za-roditelite/dneven-rezhim",
    changeFrequency: "yearly",
    priority: 0.75,
    page: "dneven-rezhim",
  },
  {
    path: "/za-roditelite/roditelski-sreshti",
    changeFrequency: "monthly",
    priority: 0.75,
    page: "roditelski-sreshti",
  },
  {
    path: "/za-roditelite/praznichen-kalendar",
    changeFrequency: "monthly",
    priority: 0.7,
    page: "praznichen-kalendar",
  },
  { path: "/za-nas/koi-sme-nie", changeFrequency: "yearly", priority: 0.8, page: "koi-sme-nie" },
  { path: "/za-nas/istoriya", changeFrequency: "yearly", priority: 0.7, page: "istoriya" },
  {
    path: "/za-nas/misiya-i-viziya",
    changeFrequency: "yearly",
    priority: 0.7,
    page: "misiya-i-viziya",
  },
  { path: "/ekip", changeFrequency: "yearly", priority: 0.8, sources: ["content/groups"] },
  {
    path: "/proekti",
    changeFrequency: "monthly",
    priority: 0.75,
    sources: ["content/projects"],
  },
  {
    path: "/galeriya",
    changeFrequency: "monthly",
    priority: 0.7,
    sources: ["content/albums"],
  },
  {
    path: "/dostap-do-informatsiya",
    changeFrequency: "yearly",
    priority: 0.65,
    page: "dostap-do-informatsiya",
  },
  {
    path: "/deklaratsiya-za-dostapnost",
    changeFrequency: "yearly",
    priority: 0.65,
    page: "deklaratsiya-za-dostapnost",
  },
  {
    path: "/politika-za-lichni-danni",
    changeFrequency: "yearly",
    priority: 0.5,
    page: "politika-za-lichni-danni",
  },
  { path: "/obshti-usloviya", changeFrequency: "yearly", priority: 0.5, page: "obshti-usloviya" },
  { path: "/karta-na-sayta", changeFrequency: "monthly", priority: 0.5 },
];

/** Content pages rendered inside a document category rather than a static route. */
const CATEGORY_PAGES: Partial<Record<(typeof DOCUMENT_CATEGORIES)[number], string>> = {
  "profil-na-kupuvacha": "profil-na-kupuvacha",
};

/** A content date usable as `lastModified` (not invalid, not in the future). */
function toDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getTime() > Date.now()
    ? undefined
    : date;
}

function maxDate(values: ReadonlyArray<string | undefined>): Date | undefined {
  return values
    .map(toDate)
    .reduce<Date | undefined>(
      (latest, date) => (date && (!latest || date > latest) ? date : latest),
      undefined
    );
}

function pageSource(slug: string): string[] {
  return [`content/pages/${slug}.mdx`, `content/pages/${slug}.md`];
}

/**
 * Builds every sitemap entry. `lastModified` is the last git commit of the
 * page's content, else a date written in the content, else left out (a wrong
 * date is worse than none).
 */
export function buildSitemapEntries(
  gitDates: ReadonlyMap<string, string>
): MetadataRoute.Sitemap {
  const lastModified = (
    sources: readonly string[],
    fallback?: Date
  ): { lastModified?: Date } => {
    const date = latestDate(gitDates, sources) ?? fallback;
    return date ? { lastModified: date } : {};
  };

  const events = getAllEvents();
  const albums = getAllAlbums();
  const documents = getAllDocuments({ includeArchived: true });

  const listFallbacks: Record<string, Date | undefined> = {
    "/sabitiya": maxDate(events.map((event) => event.date)),
    "/galeriya": maxDate(albums.map((album) => album.date)),
    "/dokumenti": maxDate(documents.map((doc) => doc.publishedDate)),
  };

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => {
    const sources = [
      ...(route.sources ?? []),
      ...(route.page ? pageSource(route.page) : []),
    ];
    const fallback = route.page
      ? toDate(getStaticPageBySlug(route.page)?.updatedAt)
      : listFallbacks[route.path];
    return {
      url: `${SITE_URL}${route.path}`,
      ...lastModified(sources, fallback),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    };
  });

  const documentCategoryEntries: MetadataRoute.Sitemap = DOCUMENT_CATEGORIES.map(
    (category) => {
      const inCategory = documents.filter((doc) => doc.category === category);
      const page = CATEGORY_PAGES[category];
      const sources = [
        ...inCategory.map((doc) => `content/documents/${doc.slug}.json`),
        ...(page ? pageSource(page) : []),
      ];
      const fallback = maxDate([
        ...inCategory.map((doc) => doc.publishedDate),
        page ? getStaticPageBySlug(page)?.updatedAt : undefined,
      ]);
      return {
        url: `${SITE_URL}/dokumenti/${category}`,
        ...lastModified(sources, fallback),
        changeFrequency: "monthly" as const,
        priority: 0.75,
      };
    }
  );

  const eventEntries: MetadataRoute.Sitemap = events.map((event) => ({
    url: `${SITE_URL}/sabitiya/${event.slug}`,
    ...lastModified(
      [`content/events/${event.slug}.mdx`, `content/events/${event.slug}.md`],
      toDate(event.date)
    ),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const projectEntries: MetadataRoute.Sitemap = getAllProjects().map(
    (project) => ({
      url: `${SITE_URL}/proekti/${project.slug}`,
      ...lastModified([
        `content/projects/${project.slug}.mdx`,
        `content/projects/${project.slug}.md`,
      ]),
      changeFrequency: "monthly",
      priority: 0.7,
    })
  );

  const groupEntries: MetadataRoute.Sitemap = getAllGroups().map((group) => ({
    url: `${SITE_URL}/ekip/${group.slug}`,
    ...lastModified([`content/groups/${group.slug}.json`]),
    changeFrequency: "yearly",
    priority: 0.65,
  }));

  const albumEntries: MetadataRoute.Sitemap = albums.map((album) => ({
    url: `${SITE_URL}/galeriya/${album.slug}`,
    ...lastModified([`content/albums/${album.slug}.json`], toDate(album.date)),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [
    ...staticEntries,
    ...documentCategoryEntries,
    ...eventEntries,
    ...projectEntries,
    ...groupEntries,
    ...albumEntries,
  ];
}
