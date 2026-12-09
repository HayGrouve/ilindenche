import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://ilindenche.net"
).replace(/\/$/, "");

/**
 * Core canonical routes for ДГ № 52 „Илинденче“.
 * Wave 1B / Wave 2C will extend this list with dynamic content collections
 * (EventPost, Project, ClassroomGroup, GalleryAlbum) once content/ is seeded.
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
    path: "/dokumenti/administrativni",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  { path: "/dokumenti/blanki", changeFrequency: "monthly", priority: 0.75 },
  {
    path: "/dokumenti/byudzhet-i-otcheti",
    changeFrequency: "monthly",
    priority: 0.75,
  },
  {
    path: "/dokumenti/obshtestven-savet",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    path: "/dokumenti/dopalnitelni-obrazovatelni-deynosti",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    path: "/dokumenti/profil-na-kupuvacha",
    changeFrequency: "monthly",
    priority: 0.7,
  },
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

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path || "/"}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
