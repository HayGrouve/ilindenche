import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { menuHref } from "@/components/menu/menu-helpers";
import { toTelHref } from "@/components/pages/format-bg";
import {
  CONTACT_LINK,
  FACT_LIST,
  FACT_TERM,
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { TINT_DISC, getGroupSymbol } from "@/components/shared/group-symbols";
import { getAllGroups, getGroupBySlug, getSiteSettings } from "@/lib/content";
import { AGE_UNIT_LABELS, BUILDING_LABELS } from "@/lib/types";

export const dynamicParams = false;

/** „Виолета Пашова“ -> „ВП“, for the staff discs. */
function initialsOf(name: string): string {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function generateStaticParams() {
  return getAllGroups().map((group) => ({ slug: group.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const group = getGroupBySlug(slug);
  if (!group) {
    return {
      title: "Група",
      description: "Информация за група в ДГ № 52 „Илинденче“ – София.",
    };
  }

  const unitLabel = AGE_UNIT_LABELS[group.ageUnit];
  const buildingLabel = BUILDING_LABELS[group.building];

  return {
    title: group.name,
    description:
      group.description ??
      `${group.name} (${unitLabel}, ${buildingLabel}) в Общинска детска градина № 52 „Илинденче“ – София.`,
    alternates: {
      canonical: `/ekip/${group.slug}`,
    },
    openGraph: pageOpenGraph({ path: `/ekip/${group.slug}` }),
  };
}

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const group = getGroupBySlug(slug);
  if (!group) {
    notFound();
  }

  const settings = getSiteSettings();
  const building =
    group.building === "building-1" ? settings.building1 : settings.building2;

  const symbol = getGroupSymbol(group.slug);
  const SymbolIcon = symbol.icon;

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[
            { label: "За нас" },
            { label: "Екип и групи", href: "/ekip" },
            { label: group.name },
          ]}
          title={
            <span className="flex items-center gap-4 sm:gap-5">
              <span
                aria-hidden="true"
                className={`grid size-14 shrink-0 place-items-center rounded-full shadow-soft ring-4 ring-white sm:size-16 ${TINT_DISC[symbol.tint]}`}
              >
                <SymbolIcon weight="fill" className="size-8 sm:size-9" />
              </span>
              <span className="min-w-0">{group.name}</span>
            </span>
          }
        >
          <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="За групата накратко">
            <li className="rounded-pill border border-border bg-white px-3.5 py-1 type-meta font-semibold text-foreground">
              {AGE_UNIT_LABELS[group.ageUnit]}
            </li>
            <li className="rounded-pill border border-border bg-white px-3.5 py-1 type-meta font-semibold text-foreground">
              {BUILDING_LABELS[group.building]}
            </li>
          </ul>
          {group.motto ? (
            <blockquote className="mt-6 max-w-[60ch] rounded-r-2xl border-l-4 border-brand-accent bg-white/80 px-5 py-3.5">
              <p className="type-lead text-foreground">„{group.motto}“</p>
            </blockquote>
          ) : null}
        </PageHeader>
      </InnerPageBand>

      <div
        className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP} grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem]`}
      >
        <article className="min-w-0 space-y-8">
          {group.photo ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-secondary shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={group.photo}
                alt={group.photoAlt ?? `Снимка на ${group.name}`}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          ) : null}

          {/* Facts and description */}
          <section
            aria-labelledby="group-about-heading"
            className="card-dvor p-6 sm:p-8"
          >
            <h2
              id="group-about-heading"
              className="type-h3 font-bold text-foreground"
            >
              За групата
            </h2>
            <dl className={`${FACT_LIST} mt-5`}>
              <dt className={FACT_TERM}>Звено</dt>
              <dd>{AGE_UNIT_LABELS[group.ageUnit]}</dd>
              {group.ageGroupLabel ? (
                <>
                  <dt className={FACT_TERM}>Възрастова група</dt>
                  <dd>{group.ageGroupLabel}</dd>
                </>
              ) : null}
              <dt className={FACT_TERM}>Сграда</dt>
              <dd>
                {BUILDING_LABELS[group.building]}, {building.address}
              </dd>
            </dl>
            {group.description ? (
              <p className="mt-6 max-w-[68ch] border-t border-border pt-6">
                {group.description}
              </p>
            ) : null}
          </section>

          {/* Staff roster */}
          <section
            aria-labelledby="group-staff-heading"
            className="card-dvor p-6 sm:p-8"
          >
            <h2
              id="group-staff-heading"
              className="type-h3 font-bold text-foreground"
            >
              Екип на групата
            </h2>

            {group.teachers.length > 0 ? (
              <ul className="mt-4 divide-y divide-border">
                {group.teachers.map((member, idx) => (
                  <li
                    key={`${member.name}-${idx}`}
                    className="flex items-center gap-4 py-4 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`grid size-11 shrink-0 place-items-center rounded-full type-meta font-bold text-foreground ${TINT_DISC[symbol.tint]}`}
                    >
                      {initialsOf(member.name)}
                    </span>
                    <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 sm:grid-cols-2 sm:items-center">
                      <p className="font-bold text-foreground">{member.name}</p>
                      <p className="type-meta text-muted-foreground sm:type-body sm:text-foreground">
                        {member.role}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 max-w-[68ch]">
                Информацията за екипа на групата се актуализира в началото на
                учебната година.
              </p>
            )}
          </section>

          <p>
            <Link href="/ekip" className="link-text">
              Обратно към всички групи
            </Link>
          </p>
        </article>

        {/* Building & parent quick links */}
        <aside className="flex flex-col gap-6 lg:sticky lg:top-28">
          <SidePanel title={`${building.label} · ${building.district}`}>
            <dl className="space-y-3">
              <div>
                <dt className="type-meta text-muted-foreground">Адрес</dt>
                <dd>{building.address}</dd>
              </div>
              <div>
                <dt className="type-meta text-muted-foreground">Работно време</dt>
                <dd className="tabular-nums">{building.workingHours}</dd>
              </div>
              <div>
                <dt className="type-meta text-muted-foreground">Телефон</dt>
                <dd>
                  <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                    <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                    {building.phone}
                  </a>
                </dd>
              </div>
            </dl>
            <p>
              <Link href="/kontakti" className="link-text">
                Карта и всички контакти
              </Link>
            </p>
          </SidePanel>

          <SidePanel title="Полезно за родителите">
            <SideLinks
              items={[
                {
                  label: `Седмично меню (${AGE_UNIT_LABELS[group.ageUnit]})`,
                  href: menuHref(group.ageUnit),
                },
                { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
                { label: "Бланки за отсъствие", href: "/dokumenti/blanki" },
                {
                  label: "Отсъствия и болест",
                  href: "/za-roditelite/otsastviya",
                },
              ]}
            />
          </SidePanel>
        </aside>
      </div>
    </div>
  );
}
