import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("obshti-usloviya");
  return {
    title: page?.title ?? "Общи условия",
    description:
      page?.subtitle ??
      "Общи условия за ползване на официалния уебсайт на Общинска детска градина № 52 „Илинденче“ – София.",
    alternates: { canonical: "/obshti-usloviya" },
    openGraph: pageOpenGraph({ path: "/obshti-usloviya" }),
  };
}

export default function ObshtiUsloviyaPage() {
  const page = getStaticPageBySlug("obshti-usloviya");
  if (!page) {
    notFound();
  }

  const aside = (
    <SidePanel title="Правна информация" navLabel="Правна информация">
      <SideLinks
        items={[
          { label: "Декларация за достъпност", href: "/deklaratsiya-za-dostapnost" },
          { label: "Политика за лични данни", href: "/politika-za-lichni-danni" },
          { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
          { label: "Карта на сайта", href: "/karta-na-sayta" },
          { label: "Контакти", href: "/kontakti" },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "Правна информация" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
