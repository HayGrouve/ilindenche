import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { toTelHref } from "@/components/pages/format-bg";
import {
  CONTACT_LINK,
  FACT_LIST,
  FACT_TERM,
  PAGE_CONTAINER,
  PageHeader,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { getAllGroups, getGroupBySlug, getSiteSettings } from "@/lib/content";
import { AGE_UNIT_LABELS, BUILDING_LABELS } from "@/lib/types";

export const dynamicParams = false;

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

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader
        breadcrumbs={[
          { label: "Екип и групи", href: "/ekip" },
          { label: group.name },
        ]}
        title={group.name}
      />

      <div className="mt-10 grid grid-cols-1 items-start gap-x-16 gap-y-14 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="min-w-0">
          <dl className={FACT_LIST}>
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

          {group.photo ? (
            <div className="mt-10 overflow-hidden rounded-md bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={group.photo}
                alt={group.photoAlt ?? `Снимка на ${group.name}`}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          ) : null}

          {group.motto ? (
            <blockquote className="mt-10 max-w-[68ch] rounded-md bg-[var(--mint-strong)] px-5 py-4 sm:px-6 sm:py-5">
              <p className="type-lead font-semibold text-foreground">
                „{group.motto}“
              </p>
            </blockquote>
          ) : null}

          {group.description ? (
            <section aria-labelledby="group-about-heading" className="mt-12">
              <h2 id="group-about-heading" className="section-heading">
                За групата
              </h2>
              <p className="mt-4 max-w-[68ch]">{group.description}</p>
            </section>
          ) : null}

          {/* Staff roles */}
          <section aria-labelledby="group-staff-heading" className="mt-12">
            <h2
              id="group-staff-heading"
              className="section-heading border-b-2 border-foreground pb-4"
            >
              Екип на групата
            </h2>

            {group.teachers.length > 0 ? (
              <ul className="divide-y divide-border border-b border-border">
                {group.teachers.map((member, idx) => (
                  <li
                    key={`${member.name}-${idx}`}
                    className="grid grid-cols-1 gap-x-6 py-4 sm:grid-cols-2"
                  >
                    <p className="font-bold text-foreground">{member.name}</p>
                    <p>{member.role}</p>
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

          <p className="mt-10">
            <Link href="/ekip" className="link-text">
              Обратно към всички групи
            </Link>
          </p>
        </article>

        {/* Building & parent quick links */}
        <aside className="flex flex-col gap-10 lg:sticky lg:top-28">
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
                  href: "/sedmichno-menyu",
                },
                { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
                { label: "Бланки за отсъствие", href: "/dokumenti/blanki" },
              ]}
            />
          </SidePanel>
        </aside>
      </div>
    </div>
  );
}
