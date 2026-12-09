import type { MetadataRoute } from "next";
import {
  getAllAlbums,
  getAllEvents,
  getAllGroups,
  getAllProjects,
} from "@/lib/content";
import { DOCUMENT_CATEGORIES } from "@/lib/types";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://ilindenche.net"
).replace(/\/$/, "");

/**
 * Core canonical static routes for ДГ № 52 „Илинденче“.
 * Dynamic collections (EventPost, Project, ClassroomGroup, GalleryAlbum)
 * and all 8 DocumentCategory routes are merged below.
 */
const STATIC_ROUTES: readonly {
  path: string;
  changeFrequency: NonNullable<
    MetadataRoute.Sitemap[number]["changeFrequency"]
  >;
  priority: number;
}[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0 },
  { path: "/sedmichno-menyu", changeFrequency: "weekly", priority: 0.95 },
  { path: "/sabitiya", changeFrequency: "weekly", priority: 0.9 },
  { path: "/dokumenti", changeFrequency: "weekly", priority: 0.9 },
  { path: "/kontakti", changeFrequency: "monthly", priority: 0.9 },
  { path: "/za-roditelite/priem", changeFrequency: "monthly", priority: 0.85 },
  {
    path: "/za-roditelite/dokumenti-pri-postapvane",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    path: "/za-roditelite/dneven-rezhim",
    changeFrequency: "yearly",
    priority: 0.75,
  },
  {
    path: "/za-roditelite/roditelski-sreshti",
    changeFrequency: "monthly",
    priority: 0.75,
  },
  {
    path: "/za-roditelite/praznichen-kalendar",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  { path: "/za-nas/koi-sme-nie", changeFrequency: "yearly", priority: 0.8 },
  { path: "/za-nas/istoriya", changeFrequency: "yearly", priority: 0.7 },
  { path: "/za-nas/misiya-i-viziya", changeFrequency: "yearly", priority: 0.7 },
  { path: "/ekip", changeFrequency: "yearly", priority: 0.8 },
  { path: "/proekti", changeFrequency: "monthly", priority: 0.75 },
  { path: "/galeriya", changeFrequency: "monthly", priority: 0.7 },
  {
    path: "/dostap-do-informatsiya",
    changeFrequency: "yearly",
    priority: 0.65,
  },
  {
    path: "/deklaratsiya-za-dostapnost",
    changeFrequency: "yearly",
    priority: 0.65,
  },
  {
    path: "/politika-za-lichni-danni",
    changeFrequency: "yearly",
    priority: 0.5,
  },
  { path: "/obshti-usloviya", changeFrequency: "yearly", priority: 0.5 },
  { path: "/karta-na-sayta", changeFrequency: "monthly", priority: 0.5 },
];

function safeDate(isoDate: string | undefined, fallback: Date): Date {
  if (!isoDate) return fallback;
  const parsed = new Date(isoDate);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path || "/"}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const documentCategoryEntries: MetadataRoute.Sitemap =
    DOCUMENT_CATEGORIES.map((category) => ({
      url: `${SITE_URL}/dokumenti/${category}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    }));

  const eventEntries: MetadataRoute.Sitemap = getAllEvents().map((event) => ({
    url: `${SITE_URL}/sabitiya/${event.slug}`,
    lastModified: safeDate(event.date, now),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const projectEntries: MetadataRoute.Sitemap = getAllProjects().map(
    (project) => ({
      url: `${SITE_URL}/proekti/${project.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    })
  );

  const groupEntries: MetadataRoute.Sitemap = getAllGroups().map((group) => ({
    url: `${SITE_URL}/ekip/${group.slug}`,
    lastModified: now,
    changeFrequency: "yearly",
    priority: 0.65,
  }));

  const albumEntries: MetadataRoute.Sitemap = getAllAlbums().map((album) => ({
    url: `${SITE_URL}/galeriya/${album.slug}`,
    lastModified: safeDate(album.date, now),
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
