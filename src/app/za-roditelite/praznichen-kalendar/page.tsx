import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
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
