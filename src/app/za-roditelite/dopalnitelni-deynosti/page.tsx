import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

const SLUG = "dopalnitelni-deynosti";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug(SLUG);
  return {
    title: page?.title ?? "Допълнителни дейности",
    description:
      page?.subtitle ??
      "Допълнителни образователни дейности (ДОД) в ДГ № 52 „Илинденче“ – София: дейности, конкурси и документи.",
    alternates: { canonical: "/za-roditelite/dopalnitelni-deynosti" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/dopalnitelni-deynosti" }),
  };
}

export default function DopalnitelniDeynostiPage() {
  const page = getStaticPageBySlug(SLUG);
  if (!page) {
    notFound();
  }

  const aside = (
    <SidePanel title="Официални документи">
      <p>
        Обяви, протоколи и заповеди за допълнителните образователни дейности,
        включително архив от предишни години.
      </p>
      <SideLinks
        items={[
          {
            label: "Документи за ДОД",
            href: "/dokumenti/dopalnitelni-obrazovatelni-deynosti",
          },
          { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
          { label: "Въпроси? Свържете се с нас", href: "/kontakti" },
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
      aside={aside}
    />
  );
}
