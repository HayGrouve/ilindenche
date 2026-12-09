import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("praznichen-kalendar");
  return {
    title: page?.title ?? "Празничен календар",
    description:
      page?.seoDescription ??
      "Празничен календар, почивни дни и традиционни тържества в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/praznichen-kalendar" },
  };
}

export default function PraznichenKalendarPage() {
  const page = getStaticPageBySlug("praznichen-kalendar");
  if (!page) {
    notFound();
  }

  const aside = (
    <div className="card-dvor space-y-4 p-5 shadow-xs">
      <h2 className="text-base font-bold text-foreground">
        Празници и моменти в двора
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Разгледайте репортажи и снимки от отминалите ни тържества, работилници и
        празнични дни.
      </p>
      <div className="flex flex-col gap-2.5">
        <Link href="/sabitiya" className="btn-pill w-full text-sm">
          <CalendarBlankIcon weight="bold" className="size-4" aria-hidden="true" />
          Към раздел „Събития“
        </Link>
        <Link
          href="/galeriya"
          className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Галерия със снимки
        </Link>
        <Link
          href="/za-roditelite/dneven-rezhim"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Дневен режим
        </Link>
      </div>
    </div>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="За родителите"
      breadcrumbs={[
        { label: "За родителите", href: "/za-roditelite/priem" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
