import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  PhoneCallIcon,
  ScalesIcon,
  WheelchairIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { toTelHref } from "@/components/pages/format-bg";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("deklaratsiya-za-dostapnost");
  return {
    title: page?.title ?? "Декларация за достъпност",
    description:
      page?.seoDescription ??
      "Декларация за достъпност на сайта на ДГ № 52 „Илинденче“ (ilindenche.net) съгласно чл. 58в от ЗЕУ, EN 301 549 V3.2.1 (WCAG 2.1 AA) и процедурата пред МИДТ.",
    alternates: { canonical: "/deklaratsiya-za-dostapnost" },
  };
}

export default function DeklaratsiyaZaDostapnostPage() {
  const page = getStaticPageBySlug("deklaratsiya-za-dostapnost");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <div className="rounded-[var(--radius-sm)] border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
            <WheelchairIcon weight="bold" className="size-4" aria-hidden="true" />
            EN 301 549 V3.2.1 · WCAG 2.1 AA · чл. 58в от ЗЕУ
          </p>
          <p className="text-base font-bold text-foreground">
            Статус: Частично съответствие · Надзорен орган: МИДТ
          </p>
          <p className="text-sm text-muted-foreground">
            Отговаряме на сигнали за достъпност в срок до 1 месец. При нужда от
            достъпен формат на документ се свържете с нас по имейл или телефон.
          </p>
        </div>
      </div>
    </div>
  );

  const aside = (
    <>
      {/* Kindergarten feedback contact */}
      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <CheckCircleIcon
            weight="bold"
            className="size-5 text-[var(--brand)]"
            aria-hidden="true"
          />
          Обратна връзка и сигнали
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Ако срещнете затруднения с достъпността на сайта, моля, пишете ни или
          се обадете:
        </p>
        <div className="flex flex-col gap-2 text-sm">
          <a
            href={`mailto:${settings.email}`}
            className="inline-flex items-center gap-2 font-bold text-[var(--brand)] hover:underline"
          >
            <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
            {settings.email}
          </a>
          <a
            href={toTelHref(settings.building1.phone)}
            className="inline-flex items-center gap-2 font-bold text-[var(--brand)] tabular-nums hover:underline"
          >
            <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
            {settings.building1.phone}
          </a>
        </div>
        <p className="rounded-[10px] bg-[var(--brand-soft)] px-3 py-2 text-xs text-foreground">
          Срок за отговор от ДГ № 52 „Илинденче“: <strong>до 1 месец</strong>.
        </p>
      </div>

      {/* Highlighted МИДТ Enforcement Contact */}
      <div className="rounded-[var(--radius-card)] border-2 border-[var(--brand)] bg-white p-5 shadow-xs">
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
          <ScalesIcon weight="bold" className="size-4" aria-hidden="true" />
          Процедура по прилагане (чл. 58г ЗЕУ)
        </p>
        <h2 className="text-base leading-snug font-bold text-foreground">
          Министерство на иновациите и дигиталната трансформация (МИДТ)
        </h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">
              Официален портал
            </dt>
            <dd>
              <a
                href="https://midt.gov.bg/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[var(--brand)] hover:underline"
              >
                midt.gov.bg
                <ArrowSquareOutIcon weight="bold" className="size-3.5" aria-hidden="true" />
                <span className="sr-only"> (отваря се в нов прозорец)</span>
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">
              Електронна поща
            </dt>
            <dd>
              <a
                href="mailto:docs@midt.government.bg"
                className="font-bold text-[var(--brand)] hover:underline"
              >
                docs@midt.government.bg
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">
              Телефон за сигнали за достъпност
            </dt>
            <dd>
              <a
                href="tel:+35929492119"
                className="font-bold text-[var(--brand)] tabular-nums hover:underline"
              >
                +359 2 949 2119
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">
              Сигурно електронно връчване (ССЕВ)
            </dt>
            <dd>
              <a
                href="https://edelivery.egov.bg/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline"
              >
                edelivery.egov.bg
                <ArrowSquareOutIcon weight="bold" className="size-3.5" aria-hidden="true" />
                <span className="sr-only"> (отваря се в нов прозорец)</span>
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">
              Пощенски адрес
            </dt>
            <dd className="text-foreground/90">
              гр. София 1000, ул. „Княз Александър I“ № 12
            </dd>
          </div>
        </dl>
      </div>

      <nav aria-label="Правна информация" className="card-dvor p-5 shadow-xs">
        <h2 className="mb-3 text-base font-bold text-foreground">
          Правна информация
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
            { label: "Политика за лични данни", href: "/politika-za-lichni-danni" },
            { label: "Общи условия", href: "/obshti-usloviya" },
            { label: "Карта на сайта", href: "/karta-na-sayta" },
          ].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
              >
                <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="Правна информация"
      breadcrumbs={[{ label: "Правна информация" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
