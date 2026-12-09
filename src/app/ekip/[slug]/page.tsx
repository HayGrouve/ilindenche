import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BabyIcon,
  BowlFoodIcon,
  BuildingsIcon,
  CaretRightIcon,
  ChalkboardTeacherIcon,
  ClockIcon,
  HouseIcon,
  MapPinIcon,
  PhoneCallIcon,
  QuotesIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { toTelHref } from "@/components/pages/format-bg";
import { Badge } from "@/components/ui/badge";
import { getAllGroups, getGroupBySlug, getSiteSettings } from "@/lib/content";
import { AGE_UNIT_LABELS, BUILDING_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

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
  const isNursery = group.ageUnit === "nursery";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Навигационна пътека" className="mb-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xs transition-colors hover:text-[var(--brand)] hover:underline"
            >
              <HouseIcon weight="bold" className="size-3.5" aria-hidden="true" />
              <span>Начало</span>
            </Link>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <CaretRightIcon
              weight="bold"
              className="size-3 text-muted-foreground/70"
              aria-hidden="true"
            />
            <Link
              href="/ekip"
              className="rounded-xs transition-colors hover:text-[var(--brand)] hover:underline"
            >
              Екип и групи
            </Link>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <CaretRightIcon
              weight="bold"
              className="size-3 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span aria-current="page" className="font-semibold text-foreground">
              {group.name}
            </span>
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Main group detail card */}
        <article className="card-dvor p-6 shadow-xs sm:p-9 lg:col-span-8">
          <header className="border-b border-border pb-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge
                variant={isNursery ? "default" : "secondary"}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold",
                  isNursery
                    ? "bg-[var(--brand-accent)] text-foreground"
                    : "bg-secondary text-[var(--brand)]"
                )}
              >
                {isNursery ? (
                  <BabyIcon weight="bold" className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChalkboardTeacherIcon
                    weight="bold"
                    className="size-3.5"
                    aria-hidden="true"
                  />
                )}
                Звено „{AGE_UNIT_LABELS[group.ageUnit]}“
              </Badge>
              <Badge
                variant="outline"
                className="rounded-full border-border px-3 py-1 text-xs font-semibold text-foreground"
              >
                <BuildingsIcon weight="bold" className="size-3.5 text-[var(--brand)]" aria-hidden="true" />
                {BUILDING_LABELS[group.building]}
              </Badge>
              {group.ageGroupLabel ? (
                <span className="text-xs font-semibold text-muted-foreground">
                  {group.ageGroupLabel}
                </span>
              ) : null}
            </div>

            <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
              {group.name}
            </h1>
          </header>

          {group.photo ? (
            <div className="mt-6 overflow-hidden rounded-[var(--radius-sm)] border border-border bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={group.photo}
                alt={group.photoAlt ?? `Снимка на ${group.name}`}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          ) : null}

          <div className="mt-6 space-y-6">
            {group.motto ? (
              <blockquote className="flex items-start gap-3 rounded-[var(--radius-sm)] border-l-4 border-[var(--brand)] bg-[var(--brand-soft)] p-5">
                <QuotesIcon
                  weight="fill"
                  className="mt-0.5 size-6 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <p className="text-base leading-relaxed font-medium italic text-foreground">
                  „{group.motto}“
                </p>
              </blockquote>
            ) : null}

            {group.description ? (
              <section aria-labelledby="group-about-heading" className="space-y-2">
                <h2
                  id="group-about-heading"
                  className="text-xl font-bold text-foreground"
                >
                  За групата
                </h2>
                <p className="text-base leading-7 text-foreground/90">
                  {group.description}
                </p>
              </section>
            ) : null}

            {/* Staff roles */}
            <section aria-labelledby="group-staff-heading" className="space-y-3">
              <h2
                id="group-staff-heading"
                className="flex items-center gap-2 text-xl font-bold text-foreground"
              >
                <UsersThreeIcon
                  weight="bold"
                  className="size-5 text-[var(--brand)]"
                  aria-hidden="true"
                />
                Екип на групата
              </h2>

              {group.teachers.length > 0 ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {group.teachers.map((member, idx) => (
                    <li
                      key={`${member.name}-${idx}`}
                      className="rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)]/65 p-4"
                    >
                      <p className="text-base font-bold text-foreground">
                        {member.name}
                      </p>
                      <p className="mt-1 text-sm font-medium text-muted-foreground">
                        {member.role}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Информацията за екипа на групата се актуализира в началото на
                  учебната година.
                </p>
              )}
            </section>
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <Link href="/ekip" className="btn-pill-outline text-sm">
              <ArrowLeftIcon weight="bold" className="size-4" aria-hidden="true" />
              Обратно към всички групи
            </Link>
          </div>
        </article>

        {/* Building & Parent Quick Links Aside */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="card-dvor space-y-4 p-5 shadow-xs">
            <h2 className="text-base font-bold text-foreground">
              {building.label} · {building.district}
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPinIcon
                  weight="bold"
                  className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground">
                  <span className="sr-only">Адрес: </span>
                  {building.address}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ClockIcon
                  weight="bold"
                  className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <span className="text-muted-foreground tabular-nums">
                  <span className="sr-only">Работно време: </span>
                  {building.workingHours}
                </span>
              </li>
            </ul>
            <div className="flex flex-col gap-2.5 pt-1">
              <a
                href={toTelHref(building.phone)}
                className="btn-pill w-full text-sm tabular-nums"
              >
                <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
                {building.phone}
              </a>
              <Link
                href="/kontakti"
                className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
              >
                Карта и всички контакти
                <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="card-dvor space-y-3 p-5 shadow-xs">
            <h2 className="text-base font-bold text-foreground">
              Полезно за родителите
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/sedmichno-menyu"
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
                >
                  <BowlFoodIcon weight="bold" className="size-4" aria-hidden="true" />
                  Седмично меню ({AGE_UNIT_LABELS[group.ageUnit]})
                </Link>
              </li>
              <li>
                <Link
                  href="/za-roditelite/dneven-rezhim"
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
                >
                  <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
                  Дневен режим
                </Link>
              </li>
              <li>
                <Link
                  href="/dokumenti/blanki"
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
                >
                  <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
                  Бланки за отсъствие
                </Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
