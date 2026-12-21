import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import {
  getAllGroups,
  getSiteSettings,
  getStaticPageBySlug,
} from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("koi-sme-nie");
  return {
    title: page?.title ?? "Кои сме ние",
    description:
      page?.subtitle ??
      "Представяне на ДГ № 52 „Илинденче“ – Сграда 1 и Сграда 2, яслена и градински групи, образователна среда и грижа за децата.",
    alternates: { canonical: "/za-nas/koi-sme-nie" },
    openGraph: pageOpenGraph({ path: "/za-nas/koi-sme-nie" }),
  };
}

export default function KoiSmeNiePage() {
  const page = getStaticPageBySlug("koi-sme-nie");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();
  const groups = getAllGroups();
  const nurseryCount = groups.filter((g) => g.ageUnit === "nursery").length;
  const kindergartenCount = groups.length - nurseryCount;

  const aside = (
    <>
      <SidePanel title="Накратко за градината">
        <dl className="space-y-3">
          <div>
            <dt className="type-meta text-muted-foreground">Две сгради</dt>
            <dd>Сграда 1 (ул. „Пловдив“ № 25) и Сграда 2 (ул. „Кукуш“ № 15)</dd>
          </div>
          <div>
            <dt className="type-meta text-muted-foreground">Групи</dt>
            <dd>
              {groups.length} групи: {nurseryCount}{" "}
              {nurseryCount === 1 ? "яслена" : "яслени"} и {kindergartenCount}{" "}
              {kindergartenCount === 1 ? "градинска" : "градински"}
            </dd>
          </div>
          <div>
            <dt className="type-meta text-muted-foreground">Работно време</dt>
            <dd className="tabular-nums">{settings.workingHours}</dd>
          </div>
        </dl>
      </SidePanel>

      <SidePanel title="Още в раздел „За нас“" navLabel="Свързани страници в За нас">
        <SideLinks
          items={[
            { label: "История", href: "/za-nas/istoriya" },
            { label: "Мисия и визия", href: "/za-nas/misiya-i-viziya" },
            { label: "Екип и групи", href: "/ekip" },
            { label: "Проекти", href: "/proekti" },
            { label: "Контакти и карти", href: "/kontakti" },
          ]}
        />
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "За нас" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
