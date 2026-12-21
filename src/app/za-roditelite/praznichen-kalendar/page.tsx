import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ClosuresTable } from "@/components/pages/ClosuresTable";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getSofiaDateIso } from "@/lib/sofia-date";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("praznichen-kalendar");
  return {
    title: page?.title ?? "Празничен календар",
    description:
      page?.subtitle ??
      "Празничен календар, почивни дни и традиционни тържества в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/praznichen-kalendar" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/praznichen-kalendar" }),
  };
}

export default function PraznichenKalendarPage() {
  const page = getStaticPageBySlug("praznichen-kalendar");
  if (!page) {
    notFound();
  }

  const { closures } = getSiteSettings();

  const aside = (
    <SidePanel title="Празници и моменти в двора">
      <p>
        Разгледайте репортажи и снимки от отминалите ни тържества, работилници и
        празнични дни.
      </p>
      <SideLinks
        items={[
          { label: "Към раздел „Събития“", href: "/sabitiya" },
          { label: "Галерия със снимки", href: "/galeriya" },
          { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[
        { label: "За родителите" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      topCallout={
        closures.length > 0 ? (
          <ClosuresTable
            closures={closures}
            initialTodayIso={getSofiaDateIso()}
          />
        ) : undefined
      }
      aside={aside}
    />
  );
}
