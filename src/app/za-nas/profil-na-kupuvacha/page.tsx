import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr";
import {
  Callout,
  NewWindowNote,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("profil-na-kupuvacha");
  return {
    title: page?.title ?? "Профил на купувача",
    description:
      page?.seoDescription ??
      "Профил на купувача на ДГ № 52 „Илинденче“ и връзка към Централизираната автоматизирана информационна система за електронни обществени поръчки (ЦАИС ЕОП).",
    alternates: { canonical: "/dokumenti/profil-na-kupuvacha" },
  };
}

export default function ProfilNaKupuvachaPage() {
  const page = getStaticPageBySlug("profil-na-kupuvacha");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <Callout
      title={<>Обществени поръчки на {settings.shortName}</>}
      action={
        <a
          href={settings.caisEopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill"
        >
          <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
          Отворете ЦАИС ЕОП (app.eop.bg)
          <NewWindowNote />
        </a>
      }
    >
      <p className="tabular-nums">
        ЕИК за търсене в портала:{" "}
        <strong className="font-bold">{settings.eik}</strong>
      </p>
      <p className="type-meta">ЦАИС ЕОП · чл. 36а от ЗОП</p>
    </Callout>
  );

  const aside = (
    <SidePanel title="Документи и прозрачност">
      <p>
        Можете да разгледате и публикуваните документи в категория „Профил на
        купувача“, както и тримесечните отчети за бюджета.
      </p>
      <SideLinks
        items={[
          {
            label: "Документи „Профил на купувача“",
            href: "/dokumenti/profil-na-kupuvacha",
          },
          { label: "Бюджет и отчети", href: "/dokumenti/byudzhet-i-otcheti" },
          {
            label: "Достъп до информация (ЗДОИ)",
            href: "/dostap-do-informatsiya",
          },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="Прозрачност"
      breadcrumbs={[
        { label: "За нас", href: "/za-nas/koi-sme-nie" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
