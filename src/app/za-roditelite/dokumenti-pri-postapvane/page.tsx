import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dokumenti-pri-postapvane");
  return {
    title: page?.title ?? "Документи при постъпване",
    description:
      page?.subtitle ??
      "Списък с административни документи и медицински изследвания при постъпване в ДГ № 52 „Илинденче“.",
    alternates: { canonical: "/za-roditelite/dokumenti-pri-postapvane" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/dokumenti-pri-postapvane" }),
  };
}

export default function DokumentiPriPostapvanePage() {
  const page = getStaticPageBySlug("dokumenti-pri-postapvane");
  if (!page) {
    notFound();
  }

  const aside = (
    <>
      <SidePanel title="Изтеглете образците">
        <p>
          Всички актуални бланки и Споразумението за възпитание и обучение са
          налични за изтегляне в библиотеката с документи.
        </p>
        <SideLinks
          items={[
            {
              label: "Документи при постъпване (PDF)",
              href: "/dokumenti/dokumenti-pri-postapvane",
            },
            { label: "Бланки за отсъствие", href: "/dokumenti/blanki" },
          ]}
        />
      </SidePanel>

      <SidePanel title="Полезно преди първия ден" navLabel="Свързани страници за родителите">
        <SideLinks
          items={[
            { label: "Прием (ИСОДЗ / kg.sofia.bg)", href: "/za-roditelite/priem" },
            { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
            { label: "Седмично меню", href: "/sedmichno-menyu" },
            { label: "Контакти и работно време", href: "/kontakti" },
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
