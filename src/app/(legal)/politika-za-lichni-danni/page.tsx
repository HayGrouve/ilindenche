import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  EnvelopeSimpleIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { toTelHref } from "@/components/pages/format-bg";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("politika-za-lichni-danni");
  return {
    title: page?.title ?? "Политика за лични данни",
    description:
      page?.seoDescription ??
      "Политика за защита на личните данни на ДГ № 52 „Илинденче“ – София, без проследяващи бисквитки и външни тракери.",
    alternates: { canonical: "/politika-za-lichni-danni" },
  };
}

export default function PolitikaZaLichniDanniPage() {
  const page = getStaticPageBySlug("politika-za-lichni-danni");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <div className="rounded-[var(--radius-sm)] border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-5">
      <p className="flex items-center gap-2 text-sm font-bold text-[var(--brand)]">
        <ShieldCheckIcon weight="bold" className="size-5 shrink-0" aria-hidden="true" />
        Този уебсайт не използва проследяващи или рекламни бисквитки
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        Съгласно чл. 4а, ал. 4 от ЗЕТ не се изисква банер за съгласие с
        бисквитки. Външните карти се зареждат единствено след Ваше изрично
        натискане.
      </p>
    </div>
  );

  const aside = (
    <>
      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Длъжностно лице по защита на данните
        </h2>
        <p className="text-sm font-medium text-foreground">{settings.dpo.name}</p>
        <div className="flex flex-col gap-2 text-sm">
          <a
            href={`mailto:${settings.dpo.email}`}
            className="inline-flex items-center gap-2 font-bold text-[var(--brand)] hover:underline"
          >
            <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
            {settings.dpo.email}
          </a>
          {settings.dpo.phone ? (
            <a
              href={toTelHref(settings.dpo.phone)}
              className="inline-flex items-center gap-2 font-bold text-[var(--brand)] tabular-nums hover:underline"
            >
              <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
              {settings.dpo.phone}
            </a>
          ) : null}
        </div>
      </div>

      <div className="card-dvor space-y-2.5 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">Надзорен орган</h2>
        <p className="text-sm text-muted-foreground">
          Комисия за защита на личните данни (КЗЛД), гр. София 1592, бул.
          „Проф. Цветан Лазаров“ № 2
        </p>
        <a
          href="https://www.cpdp.bg/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-bold text-[var(--brand)] hover:underline"
        >
          cpdp.bg
          <ArrowSquareOutIcon weight="bold" className="size-3.5" aria-hidden="true" />
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
      </div>

      <nav aria-label="Правна информация" className="card-dvor p-5 shadow-xs">
        <h2 className="mb-3 text-base font-bold text-foreground">
          Правна информация
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "Декларация за достъпност", href: "/deklaratsiya-za-dostapnost" },
            { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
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
