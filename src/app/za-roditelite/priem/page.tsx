import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ClipboardTextIcon,
  FileTextIcon,
  PhoneCallIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { toTelHref } from "@/components/pages/format-bg";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("priem");
  return {
    title: page?.title ?? "Прием",
    description:
      page?.seoDescription ??
      "Информация за прием на деца в Ясла и Детска градина в ДГ № 52 „Илинденче“ през системата ИСОДЗ (kg.sofia.bg).",
    alternates: { canonical: "/za-roditelite/priem" },
  };
}

export default function PriemPage() {
  const page = getStaticPageBySlug("priem");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <div className="rounded-[var(--radius-sm)] border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
            <ClipboardTextIcon weight="bold" className="size-4" aria-hidden="true" />
            Електронно кандидатстване · Столична община
          </p>
          <p className="text-base font-bold text-foreground">
            Информационна система ИСОДЗ (kg.sofia.bg)
          </p>
          <p className="text-sm text-muted-foreground">
            Подайте кандидатура за звено Ясла или звено Детска градина и следете
            графика на класиранията.
          </p>
        </div>
        <a
          href={settings.admissionsPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill shrink-0"
        >
          Към kg.sofia.bg
          <ArrowSquareOutIcon weight="bold" className="size-4" aria-hidden="true" />
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
      </div>
    </div>
  );

  const aside = (
    <>
      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Следваща стъпка при класиране
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Вижте пълния списък с медицински изследвания и административни
          документи за записване в Сграда 1.
        </p>
        <div className="flex flex-col gap-2.5 pt-1">
          <Link
            href="/za-roditelite/dokumenti-pri-postapvane"
            className="btn-pill w-full text-sm"
          >
            Документи при постъпване
            <ArrowRightIcon weight="bold" className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/dokumenti/dokumenti-pri-postapvane"
            className="btn-pill-outline w-full text-sm"
          >
            <FileTextIcon weight="bold" className="size-4" aria-hidden="true" />
            Образци и споразумение (PDF)
          </Link>
        </div>
      </div>

      <div className="card-dvor space-y-2.5 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Въпроси за приема
        </h2>
        <p className="text-sm text-muted-foreground">
          Администрацията в {settings.building1.label} ({settings.building1.address})
          е на Ваше разположение.
        </p>
        <a
          href={toTelHref(settings.building1.phone)}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] tabular-nums hover:underline"
        >
          <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
          {settings.building1.phone}
        </a>
      </div>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="За родителите"
      breadcrumbs={[{ label: "За родителите" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
