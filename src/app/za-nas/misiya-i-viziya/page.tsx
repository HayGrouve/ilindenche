import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("misiya-i-viziya");
  return {
    title: page?.title ?? "Мисия и визия",
    description:
      page?.subtitle ??
      "Мисия, визия и образователни ценности на ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-nas/misiya-i-viziya" },
    openGraph: pageOpenGraph({ path: "/za-nas/misiya-i-viziya" }),
  };
}

export default function MisiyaIViziyaPage() {
  const page = getStaticPageBySlug("misiya-i-viziya");
  if (!page) {
    notFound();
  }

  const aside = (
    <>
      <SidePanel title="Стратегически документи">
        <p>
          Стратегията за развитие и Правилникът за дейността са достъпни
           в библиотеката с официални документи.
        </p>
        <p>
          <Link href="/dokumenti/administrativni" className="link-text">
            Административни документи
          </Link>
        </p>
      </SidePanel>

      <SidePanel title="Полезни връзки" navLabel="Свързани страници в За нас">
        <SideLinks
          items={[
            { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
            { label: "История", href: "/za-nas/istoriya" },
            { label: "Екип и групи", href: "/ekip" },
            { label: "Проекти", href: "/proekti" },
          ]}
        />
      </SidePanel>
    </>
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
