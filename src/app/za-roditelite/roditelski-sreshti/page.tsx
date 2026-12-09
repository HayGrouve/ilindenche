import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("roditelski-sreshti");
  return {
    title: page?.title ?? "Родителски срещи",
    description:
      page?.seoDescription ??
      "График и информация за родителските срещи по групи в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/roditelski-sreshti" },
  };
}

export default function RoditelskiSreshtiPage() {
  const page = getStaticPageBySlug("roditelski-sreshti");
  if (!page) {
    notFound();
  }

  const aside = (
    <SidePanel title="Свържете се с екипа">
      <p>
        Запознайте се с групите в Сграда 1 и Сграда 2 или се обърнете към нас за
        допълнителна информация.
      </p>
      <SideLinks
        items={[
          { label: "Екип и групи", href: "/ekip" },
          { label: "Контакти и приемно време", href: "/kontakti" },
          { label: "Обществен съвет", href: "/dokumenti/obshtestven-savet" },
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
