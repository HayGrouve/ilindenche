import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getStaticPageBySlug } from "@/lib/content";

const SLUG = "eplr";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug(SLUG);
  return {
    title: page?.title ?? "Екип за подкрепа за личностно развитие",
    description:
      page?.subtitle ??
      "Логопед, психолог и ресурсен учител в ДГ № 52 „Илинденче“ – София: с какво помагат и кога можете да се консултирате с тях.",
    alternates: { canonical: "/za-roditelite/eplr" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/eplr" }),
  };
}

export default function EplrPage() {
  const page = getStaticPageBySlug(SLUG);
  if (!page) {
    notFound();
  }

  const aside = (
    <SidePanel title="Още за екипа">
      <p>
        Логопедът, психологът и ресурсният учител работят заедно с учителите
        на групите и с Вас.
      </p>
      <SideLinks
        items={[
          { label: "Екип и групи", href: "/ekip" },
          { label: "Родителски срещи", href: "/za-roditelite/roditelski-sreshti" },
          { label: "Контакти и приемно време", href: "/kontakti" },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "За родителите" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
