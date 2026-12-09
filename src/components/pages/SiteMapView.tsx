import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  FolderOpenIcon,
  ImagesIcon,
  InfoIcon,
  RocketLaunchIcon,
  ScalesIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import {
  getAllAlbums,
  getAllEvents,
  getAllGroups,
  getAllProjects,
  getDocumentCategoryCounts,
} from "@/lib/content";
import {
  AGE_UNIT_LABELS,
  BUILDING_LABELS,
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
} from "@/lib/types";
import { StaticPageTemplate, type BreadcrumbItem } from "./StaticPageTemplate";
import { formatBgShortDate } from "./format-bg";

const ABOUT_LINKS = [
  { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
  { label: "История", href: "/za-nas/istoriya" },
  { label: "Мисия и визия", href: "/za-nas/misiya-i-viziya" },
  { label: "Екип и групи", href: "/ekip" },
  { label: "Проекти", href: "/proekti" },
  { label: "Профил на купувача", href: "/dokumenti/profil-na-kupuvacha" },
] as const;

const PARENTS_LINKS = [
  { label: "Седмично меню", href: "/sedmichno-menyu" },
  { label: "Прием (ИСОДЗ / kg.sofia.bg)", href: "/za-roditelite/priem" },
  {
    label: "Документи при постъпване",
    href: "/za-roditelite/dokumenti-pri-postapvane",
  },
  { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
  { label: "Родителски срещи", href: "/za-roditelite/roditelski-sreshti" },
  { label: "Празничен календар", href: "/za-roditelite/praznichen-kalendar" },
  { label: "Контакти: Сграда 1 и Сграда 2", href: "/kontakti" },
] as const;

const LEGAL_LINKS = [
  {
    label: "Декларация за достъпност (МИДТ)",
    href: "/deklaratsiya-za-dostapnost",
  },
  {
    label: "Достъп до обществена информация (ЗДОИ)",
    href: "/dostap-do-informatsiya",
  },
  { label: "Политика за лични данни", href: "/politika-za-lichni-danni" },
  { label: "Общи условия", href: "/obshti-usloviya" },
] as const;

export interface SiteMapViewProps {
  sectionLabel: string;
  breadcrumbs: readonly BreadcrumbItem[];
}

export function SiteMapView({ sectionLabel, breadcrumbs }: SiteMapViewProps) {
  const categoryCounts = getDocumentCategoryCounts();
  const groups = getAllGroups();
  const projects = getAllProjects();
  const events = getAllEvents();
  const albums = getAllAlbums();

  return (
    <StaticPageTemplate
      title="Карта на сайта"
      subtitle="Пълен преглед на всички страници, категории документи, групи, проекти и събития в сайта на ДГ № 52 „Илинденче“."
      sectionLabel={sectionLabel}
      breadcrumbs={breadcrumbs}
    >
      <div className="space-y-8">
        {/* Core institutional & parent pages */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section
            aria-labelledby="sitemap-about"
            className="rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)]/60 p-5"
          >
            <h2
              id="sitemap-about"
              className="mb-3 flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <InfoIcon
                weight="bold"
                className="size-5 text-[var(--brand)]"
                aria-hidden="true"
              />
              За нас
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="font-semibold text-[var(--brand)] hover:underline"
                >
                  Начало
                </Link>
              </li>
              {ABOUT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="sitemap-parents"
            className="rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)]/60 p-5"
          >
            <h2
              id="sitemap-parents"
              className="mb-3 flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <UsersThreeIcon
                weight="bold"
                className="size-5 text-[var(--brand)]"
                aria-hidden="true"
              />
              За родителите
            </h2>
            <ul className="space-y-2 text-sm">
              {PARENTS_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* All 8 Document Categories */}
        <section
          aria-labelledby="sitemap-documents"
          className="rounded-[var(--radius-sm)] border border-border bg-white p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="sitemap-documents"
              className="flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <FolderOpenIcon
                weight="bold"
                className="size-5 text-[var(--brand)]"
                aria-hidden="true"
              />
              Библиотека „Документи“ (8 категории)
            </h2>
            <Link
              href="/dokumenti"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              Всички документи
              <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DOCUMENT_CATEGORIES.map((category) => (
              <li
                key={category}
                className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--brand-soft)]/65 px-3 py-2 text-sm"
              >
                <Link
                  href={`/dokumenti/${category}`}
                  className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                >
                  {DOCUMENT_CATEGORY_LABELS[category]}
                </Link>
                <Badge
                  variant="secondary"
                  className="rounded-full text-xs font-bold tabular-nums"
                >
                  {categoryCounts[category]}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        {/* All Classroom Groups */}
        <section
          aria-labelledby="sitemap-groups"
          className="rounded-[var(--radius-sm)] border border-border bg-white p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="sitemap-groups"
              className="flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <UsersThreeIcon
                weight="bold"
                className="size-5 text-[var(--brand)]"
                aria-hidden="true"
              />
              Групи ({groups.length})
            </h2>
            <Link
              href="/ekip"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              Екип и групи
              <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {groups.map((group) => (
              <li
                key={group.slug}
                className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--brand-soft)]/65 px-3 py-2 text-sm"
              >
                <Link
                  href={`/ekip/${group.slug}`}
                  className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                >
                  {group.name}
                </Link>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {AGE_UNIT_LABELS[group.ageUnit]} · {BUILDING_LABELS[group.building]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Projects & Gallery */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section
            aria-labelledby="sitemap-projects"
            className="rounded-[var(--radius-sm)] border border-border bg-white p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                id="sitemap-projects"
                className="flex items-center gap-2 text-lg font-bold text-foreground"
              >
                <RocketLaunchIcon
                  weight="bold"
                  className="size-5 text-[var(--brand)]"
                  aria-hidden="true"
                />
                Проекти ({projects.length})
              </h2>
              <Link
                href="/proekti"
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Всички
              </Link>
            </div>
            <ul className="space-y-2 text-sm">
              {projects.map((project) => (
                <li key={project.slug}>
                  <Link
                    href={`/proekti/${project.slug}`}
                    className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                  >
                    {project.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="sitemap-gallery"
            className="rounded-[var(--radius-sm)] border border-border bg-white p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                id="sitemap-gallery"
                className="flex items-center gap-2 text-lg font-bold text-foreground"
              >
                <ImagesIcon
                  weight="bold"
                  className="size-5 text-[var(--brand)]"
                  aria-hidden="true"
                />
                Галерия ({albums.length})
              </h2>
              <Link
                href="/galeriya"
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Всички албуми
              </Link>
            </div>
            <ul className="space-y-2 text-sm">
              {albums.map((album) => (
                <li key={album.slug} className="flex items-baseline justify-between gap-2">
                  <Link
                    href={`/galeriya/${album.slug}`}
                    className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                  >
                    {album.title}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {formatBgShortDate(album.date)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* All Events */}
        <section
          aria-labelledby="sitemap-events"
          className="rounded-[var(--radius-sm)] border border-border bg-white p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="sitemap-events"
              className="flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <CalendarBlankIcon
                weight="bold"
                className="size-5 text-[var(--brand)]"
                aria-hidden="true"
              />
              Събития ({events.length})
            </h2>
            <Link
              href="/sabitiya"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              Всички събития
              <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <ul className="divide-y divide-border/70 text-sm">
            {events.map((event) => (
              <li
                key={event.slug}
                className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <Link
                  href={`/sabitiya/${event.slug}`}
                  className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                >
                  {event.title}
                </Link>
                <time
                  dateTime={event.date}
                  className="shrink-0 text-xs text-muted-foreground tabular-nums"
                >
                  {formatBgShortDate(event.date)}
                </time>
              </li>
            ))}
          </ul>
        </section>

        {/* Legal & Transparency */}
        <section
          aria-labelledby="sitemap-legal"
          className="rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)]/60 p-5"
        >
          <h2
            id="sitemap-legal"
            className="mb-3 flex items-center gap-2 text-lg font-bold text-foreground"
          >
            <ScalesIcon
              weight="bold"
              className="size-5 text-[var(--brand)]"
              aria-hidden="true"
            />
            Правна информация и прозрачност
          </h2>
          <ul className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {LEGAL_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="font-medium text-foreground hover:text-[var(--brand)] hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </StaticPageTemplate>
  );
}
