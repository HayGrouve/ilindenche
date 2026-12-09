import type { Metadata } from "next";
import Link from "next/link";
import {
  BuildingsIcon,
  CaretRightIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  HouseIcon,
  IdentificationCardIcon,
  MapPinIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
  UserCircleCheckIcon,
} from "@phosphor-icons/react/dist/ssr";
import { BuildingMapCard } from "@/components/pages/BuildingMapCard";
import { CopyEmailButton } from "@/components/pages/CopyEmailButton";
import { toTelHref } from "@/components/pages/format-bg";
import { Badge } from "@/components/ui/badge";
import { getSiteSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Контакти",
  description:
    "Адреси, телефони, официална електронна поща, работно и приемно време и карти на Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/kontakti",
  },
};

export default function KontaktiPage() {
  const settings = getSiteSettings();
  const buildings = [settings.building1, settings.building2];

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
              Контакти
            </span>
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="card-dvor p-6 shadow-xs sm:p-9">
        <Badge
          variant="secondary"
          className="mb-3 h-auto max-w-full rounded-2xl px-3 py-1.5 text-left text-xs leading-snug font-bold whitespace-normal text-[var(--brand)] sm:rounded-full sm:py-1"
        >
          <MapPinIcon
            weight="bold"
            className="size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{settings.municipality}</span>
        </Badge>
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          Контакти
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Свържете се директно по телефон или електронна поща с екипа на{" "}
          <strong className="font-semibold text-foreground">
            {settings.kindergartenName}
          </strong>
          . Работим в две сгради в район „Илинден“ всеки делничен ден от{" "}
          <span className="font-semibold text-foreground tabular-nums">
            07:00 до 19:00 ч.
          </span>
        </p>

        {/* Official email & institutional IDs bar */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <a
            href={`mailto:${settings.email}`}
            className="btn-pill text-sm"
          >
            <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
            {settings.email}
          </a>
          <CopyEmailButton email={settings.email} />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3.5 py-1.5 text-xs font-semibold text-foreground tabular-nums">
            <IdentificationCardIcon
              weight="bold"
              className="size-4 text-[var(--brand)]"
              aria-hidden="true"
            />
            ЕИК: {settings.eik}
          </span>
        </div>
      </header>

      {/* Two Prominent Building Cards (Сграда 1 & Сграда 2) */}
      <section aria-labelledby="buildings-contacts-heading" className="space-y-4">
        <h2
          id="buildings-contacts-heading"
          className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Нашите две сгради
        </h2>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {buildings.map((building) => (
            <article
              key={building.id}
              className="card-dvor flex flex-col justify-between gap-6 p-6 shadow-xs sm:p-7"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Badge
                      variant="secondary"
                      className="mb-2 rounded-full px-3 py-1 text-xs font-bold text-[var(--brand)]"
                    >
                      <BuildingsIcon
                        weight="bold"
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      {building.label}
                    </Badge>
                    <h3 className="text-2xl font-bold text-foreground">
                      {building.label} – {building.district}
                    </h3>
                  </div>
                </div>

                {building.notes ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {building.notes}
                  </p>
                ) : null}

                <ul className="space-y-3 rounded-[var(--radius-sm)] bg-[var(--brand-soft)]/70 p-4 text-sm">
                  <li className="flex items-start gap-2.5">
                    <MapPinIcon
                      weight="bold"
                      className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-muted-foreground">
                        Адрес
                      </p>
                      <p className="font-semibold text-foreground">
                        {building.address}
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-2.5">
                    <ClockIcon
                      weight="bold"
                      className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-muted-foreground">
                        Работно време
                      </p>
                      <p className="font-semibold text-foreground tabular-nums">
                        {building.workingHours}
                      </p>
                    </div>
                  </li>

                  {building.visitingHours ? (
                    <li className="flex items-start gap-2.5">
                      <UserCircleCheckIcon
                        weight="bold"
                        className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-bold text-muted-foreground">
                          Приемно време
                        </p>
                        <p className="font-medium text-foreground tabular-nums">
                          {building.visitingHours}
                        </p>
                      </div>
                    </li>
                  ) : null}
                </ul>

                {/* Direct click-to-call & email actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={toTelHref(building.phone)}
                    className="btn-pill text-sm tabular-nums"
                  >
                    <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
                    Обадете се: {building.phone}
                  </a>
                  <a
                    href={`mailto:${building.email}`}
                    className="btn-pill-outline text-sm"
                  >
                    <EnvelopeSimpleIcon
                      weight="bold"
                      className="size-4"
                      aria-hidden="true"
                    />
                    {building.email}
                  </a>
                </div>
              </div>

              {/* Privacy-safe map card (zero cookies on load) */}
              <BuildingMapCard building={building} />
            </article>
          ))}
        </div>
      </section>

      {/* Director & Data Protection Officer cards */}
      <section
        aria-labelledby="admin-contacts-heading"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <h2 id="admin-contacts-heading" className="sr-only">
          Ръководство и защита на личните данни
        </h2>

        <div className="card-dvor space-y-3 p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-grid size-10 place-items-center rounded-full bg-secondary text-[var(--brand)]">
              <UserCircleCheckIcon weight="bold" className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                {settings.director.title}
              </p>
              <h3 className="text-lg font-bold text-foreground">
                {settings.director.name}
              </h3>
            </div>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            <strong className="font-semibold text-foreground">
              Приемно време:
            </strong>{" "}
            {settings.director.visitingHours}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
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

        <div className="card-dvor space-y-3 p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-grid size-10 place-items-center rounded-full bg-secondary text-[var(--brand)]">
              <ShieldCheckIcon weight="bold" className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                Защита на личните данни (GDPR)
              </p>
              <h3 className="text-lg font-bold text-foreground">
                {settings.dpo.name}
              </h3>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            За въпроси и искания, свързани с обработването на лични данни или
            достъпността на сайта, можете да се свържете с нас по електронна
            поща или телефон.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
            <a
              href={`mailto:${settings.dpo.email}`}
              className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] hover:underline"
            >
              <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
              {settings.dpo.email}
            </a>
            {settings.dpo.phone ? (
              <a
                href={toTelHref(settings.dpo.phone)}
                className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] tabular-nums hover:underline"
              >
                <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
                {settings.dpo.phone}
              </a>
            ) : null}
            <Link
              href="/politika-za-lichni-danni"
              className="font-semibold text-muted-foreground underline underline-offset-4 hover:text-[var(--brand)]"
            >
              Политика за лични данни
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
