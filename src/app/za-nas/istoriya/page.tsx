import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("istoriya");
  return {
    title: page?.title ?? "История",
    description:
      page?.subtitle ??
      "История и традиции на Общинска детска градина № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-nas/istoriya" },
    openGraph: pageOpenGraph({ path: "/za-nas/istoriya" }),
  };
}

export default function IstoriyaPage() {
  const page = getStaticPageBySlug("istoriya");
  if (!page) {
    notFound();
  }

  const aside = (
    <SidePanel title="Опознайте ДГ № 52 „Илинденче“" navLabel="Свързани страници в За нас">
      <SideLinks
        items={[
          { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
          { label: "Мисия и визия", href: "/za-nas/misiya-i-viziya" },
          { label: "Екип и групи", href: "/ekip" },
          { label: "Нашите проекти", href: "/proekti" },
          { label: "Събития", href: "/sabitiya" },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[
        { label: "За нас" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
