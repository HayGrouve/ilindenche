import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  FolderOpenIcon,
  ScalesIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("profil-na-kupuvacha");
  return {
    title: page?.title ?? "Профил на купувача",
    description:
      page?.seoDescription ??
      "Профил на купувача на ДГ № 52 „Илинденче“ и връзка към Централизираната автоматизирана информационна система за електронни обществени поръчки (ЦАИС ЕОП).",
    alternates: { canonical: "/dokumenti/profil-na-kupuvacha" },
  };
}

export default function ProfilNaKupuvachaPage() {
  const page = getStaticPageBySlug("profil-na-kupuvacha");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <div className="rounded-[var(--radius-sm)] border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
            <ScalesIcon weight="bold" className="size-4" aria-hidden="true" />
            ЦАИС ЕОП · чл. 36а от ЗОП
          </p>
          <p className="text-base font-bold text-foreground">
            Обществени поръчки на {settings.shortName}
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">
            ЕИК за търсене в портала:{" "}
            <strong className="text-foreground">{settings.eik}</strong>
          </p>
        </div>
        <a
          href={settings.caisEopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill shrink-0"
        >
          Отворете ЦАИС ЕОП (app.eop.bg)
          <ArrowSquareOutIcon weight="bold" className="size-4" aria-hidden="true" />
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
      </div>
    </div>
  );

  const aside = (
    <div className="card-dvor space-y-4 p-5 shadow-xs">
      <h2 className="text-base font-bold text-foreground">
        Документи и прозрачност
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Можете да разгледате и публикуваните документи в категория „Профил на
        купувача“, както и тримесечните отчети за бюджета.
      </p>
      <div className="flex flex-col gap-2.5">
        <Link
          href="/dokumenti/profil-na-kupuvacha"
          className="btn-pill-outline w-full text-sm"
        >
          <FolderOpenIcon weight="bold" className="size-4" aria-hidden="true" />
          Документи „Профил на купувача“
        </Link>
        <Link
          href="/dokumenti/byudzhet-i-otcheti"
          className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Бюджет и отчети
        </Link>
        <Link
          href="/dostap-do-informatsiya"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Достъп до информация (ЗДОИ)
        </Link>
      </div>
    </div>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="Прозрачност"
      breadcrumbs={[
        { label: "За нас", href: "/za-nas/koi-sme-nie" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
