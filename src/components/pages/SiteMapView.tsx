import { buildGalleryEntries } from "@/components/editorial/gallery-entries";
import Link from "next/link";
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
  { label: "Отсъствия и болест", href: "/za-roditelite/otsastviya" },
  {
    label: "Допълнителни дейности (ДОД)",
    href: "/za-roditelite/dopalnitelni-deynosti",
  },
  {
    label: "Подкрепа за личностно развитие (ЕПЛР)",
    href: "/za-roditelite/eplr",
  },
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
  breadcrumbs: readonly BreadcrumbItem[];
}

const SECTION = "card-dvor p-6";
const HEADING = "type-h3 font-bold text-foreground";
const LIST = "mt-4 space-y-3";
const META = "block type-meta text-muted-foreground tabular-nums";

export function SiteMapView({ breadcrumbs }: SiteMapViewProps) {
  const categoryCounts = getDocumentCategoryCounts();
  const groups = getAllGroups();
  const projects = getAllProjects();
  const events = getAllEvents();
  const galleryEntries = buildGalleryEntries(events, getAllAlbums(), projects);

  return (
    <StaticPageTemplate
      title="Карта на сайта"
      subtitle="Пълен преглед на всички страници, категории документи, групи, проекти и събития в сайта на ДГ № 52 „Илинденче“."
      breadcrumbs={breadcrumbs}
      wide
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {/* Core institutional & parent pages */}
        <section aria-labelledby="sitemap-about" className={SECTION}>
          <h2 id="sitemap-about" className={HEADING}>
            За нас
          </h2>
          <ul className={LIST}>
            <li>
              <Link href="/" className="link-text">
                Начало
              </Link>
            </li>
            {ABOUT_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-text">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sitemap-parents" className={SECTION}>
          <h2 id="sitemap-parents" className={HEADING}>
            За родителите
          </h2>
          <ul className={LIST}>
            {PARENTS_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-text">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* All 8 Document Categories */}
        <section aria-labelledby="sitemap-documents" className={SECTION}>
          <h2 id="sitemap-documents" className={HEADING}>
            Библиотека „Документи“ (8 категории)
          </h2>
          <ul className={LIST}>
            <li>
              <Link href="/dokumenti" className="link-text">
                Всички документи
              </Link>
            </li>
            {DOCUMENT_CATEGORIES.map((category) => (
              <li key={category}>
                <Link href={`/dokumenti/${category}`} className="link-text">
                  {DOCUMENT_CATEGORY_LABELS[category]}
                </Link>{" "}
                {categoryCounts[category] > 0 ? (
                  <span className="type-meta text-muted-foreground tabular-nums">
                    ({categoryCounts[category]})
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        {/* All Classroom Groups */}
        <section aria-labelledby="sitemap-groups" className={SECTION}>
          <h2 id="sitemap-groups" className={HEADING}>
            Групи ({groups.length})
          </h2>
          <ul className={LIST}>
            <li>
              <Link href="/ekip" className="link-text">
                Екип и групи
              </Link>
            </li>
            {groups.map((group) => (
              <li key={group.slug}>
                <Link href={`/ekip/${group.slug}`} className="link-text">
                  {group.name}
                </Link>
                <span className={META}>
                  {AGE_UNIT_LABELS[group.ageUnit]} ·{" "}
                  {BUILDING_LABELS[group.building]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Projects & Gallery */}
        <section aria-labelledby="sitemap-projects" className={SECTION}>
          <h2 id="sitemap-projects" className={HEADING}>
            Проекти ({projects.length})
          </h2>
          <ul className={LIST}>
            <li>
              <Link href="/proekti" className="link-text">
                Всички
              </Link>
            </li>
            {projects.map((project) => (
              <li key={project.slug}>
                <Link href={`/proekti/${project.slug}`} className="link-text">
                  {project.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sitemap-gallery" className={SECTION}>
          <h2 id="sitemap-gallery" className={HEADING}>
            Галерия ({galleryEntries.length})
          </h2>
          <ul className={LIST}>
            <li>
              <Link href="/galeriya" className="link-text">
                Цялата галерия
              </Link>
            </li>
            {galleryEntries.map((entry) => (
              <li key={`${entry.kind}-${entry.slug}`}>
                <Link href={entry.href} className="link-text">
                  {entry.title}
                </Link>
                {entry.date ? (
                  <span className={META}>{formatBgShortDate(entry.date)}</span>
                ) : (
                  <span className={META}>
                    Проект{entry.period ? `, ${entry.period} г.` : ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* All Events */}
        <section
          aria-labelledby="sitemap-events"
          className={`${SECTION} sm:col-span-2 lg:col-span-3`}
        >
          <h2 id="sitemap-events" className={HEADING}>
            Събития ({events.length})
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-x-12 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <li className="sm:col-span-2 lg:col-span-3">
              <Link href="/sabitiya" className="link-text">
                Всички събития
              </Link>
            </li>
            {events.map((event) => (
              <li key={event.slug}>
                <Link href={`/sabitiya/${event.slug}`} className="link-text">
                  {event.title}
                </Link>
                <time dateTime={event.date} className={META}>
                  {formatBgShortDate(event.date)}
                </time>
              </li>
            ))}
          </ul>
        </section>

        {/* Legal & Transparency */}
        <section
          aria-labelledby="sitemap-legal"
          className={`${SECTION} sm:col-span-2 lg:col-span-3`}
        >
          <h2 id="sitemap-legal" className={HEADING}>
            Правна информация и прозрачност
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-x-12 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {LEGAL_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-text">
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
