import type { Metadata } from "next";
import Link from "next/link";
import {
  CaretRightIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  HouseIcon,
  MapPinIcon,
  PhoneCallIcon,
  UserCircleCheckIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { GroupDirectory } from "@/components/pages/GroupDirectory";
import { toTelHref } from "@/components/pages/format-bg";
import { Badge } from "@/components/ui/badge";
import { getAllGroups, getSiteSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Екип и групи",
  description:
    "Ръководство, педагогически екип и всички 11 групи в звената Ясла и Детска градина в Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/ekip",
  },
};

export default function EkipPage() {
  const settings = getSiteSettings();
  const groups = getAllGroups();

  const nurseryCount = groups.filter((g) => g.ageUnit === "nursery").length;
  const kindergartenCount = groups.filter(
    (g) => g.ageUnit === "kindergarten"
  ).length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Навигационна пътека">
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
            <span aria-current="page" className="font-semibold text-foreground">
              Екип и групи
            </span>
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <header className="card-dvor p-6 shadow-xs sm:p-9">
        <Badge
          variant="secondary"
          className="mb-3 h-auto max-w-full rounded-2xl px-3 py-1.5 text-left text-xs leading-snug font-bold whitespace-normal text-[var(--brand)] sm:rounded-full sm:py-1"
        >
          <UsersThreeIcon
            weight="bold"
            className="size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>За нас · Педагогически и медицински екип</span>
        </Badge>
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          Екип и групи
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          За децата в {settings.shortName} се грижи отдаден екип от учители,
          медицински сестри, помощник-възпитатели и специалисти в общо{" "}
          <strong className="font-semibold text-foreground">
            {groups.length} {groups.length === 1 ? "група" : "групи"}
          </strong>{" "}
          ({nurseryCount} {nurseryCount === 1 ? "яслена" : "яслени"} и{" "}
          {kindergartenCount}{" "}
          {kindergartenCount === 1 ? "градинска" : "градински"}), разпределени в{" "}
          <strong className="font-semibold text-foreground">Сграда 1</strong> и{" "}
          <strong className="font-semibold text-foreground">Сграда 2</strong>.
        </p>
      </header>

      {/* Leadership & Administration Card */}
      <section aria-labelledby="leadership-heading">
        <div className="card-dvor grid grid-cols-1 gap-6 p-6 shadow-xs md:grid-cols-12 sm:p-7">
          <div className="space-y-3 md:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="inline-grid size-10 place-items-center rounded-full bg-secondary text-[var(--brand)]">
                <UserCircleCheckIcon weight="bold" className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                  Ръководство и администрация
                </p>
                <h2
                  id="leadership-heading"
                  className="text-xl font-bold text-foreground"
                >
                  {settings.director.name}
                </h2>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Кабинетът на директора и деловодството на детската градина се
              намират в{" "}
              <strong className="font-semibold text-foreground">
                {settings.building1.label}
              </strong>
              . При въпроси относно приема, организацията на групите и
              ежедневието на Вашето дете можете да се свържете с нас в приемното
              време или по телефон.
            </p>
          </div>

          <div className="flex flex-col justify-center gap-2.5 rounded-[var(--radius-sm)] bg-[var(--brand-soft)] p-4 text-sm md:col-span-5">
            <div className="flex items-start gap-2">
              <ClockIcon
                weight="bold"
                className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-bold text-muted-foreground">
                  Приемно време
                </p>
                <p className="font-semibold text-foreground tabular-nums">
                  {settings.director.visitingHours}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPinIcon
                weight="bold"
                className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <p className="text-foreground/90">{settings.building1.address}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {settings.director.phone ? (
                <a
                  href={toTelHref(settings.director.phone)}
                  className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] tabular-nums hover:underline"
                >
                  <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
                  {settings.director.phone}
                </a>
              ) : null}
              <a
                href={`mailto:${settings.email}`}
                className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] hover:underline"
              >
                <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
                {settings.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Classroom Groups Grid */}
      <GroupDirectory groups={groups} />
    </div>
  );
}
