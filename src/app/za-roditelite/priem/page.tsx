import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import {
  ArrowSquareOutIcon,
  PhoneIcon,
} from "@phosphor-icons/react/dist/ssr";
import { toTelHref } from "@/components/pages/format-bg";
import {
  Callout,
  CONTACT_LINK,
  NewWindowNote,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("priem");
  return {
    title: page?.title ?? "Прием",
    description:
      page?.subtitle ??
      "Информация за прием на деца в Ясла и Детска градина в ДГ № 52 „Илинденче“ през системата ИСОДЗ (kg.sofia.bg).",
    alternates: { canonical: "/za-roditelite/priem" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/priem" }),
  };
}

export default function PriemPage() {
  const page = getStaticPageBySlug("priem");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const freePlacesHref = settings.freePlacesUrl ?? settings.admissionsPortalUrl;

  const freePlacesCallout = (
    <section
      id="svobodni-mesta"
      aria-label="Свободни места"
      className="scroll-mt-28"
    >
      <Callout
        title="Свободни места"
        action={
          <div className="flex flex-col gap-3">
            <a
              href={freePlacesHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill"
            >
              <ArrowSquareOutIcon
                className="size-5 shrink-0"
                aria-hidden="true"
              />
              {settings.freePlacesUrl
                ? "Свободни места в ДГ № 52"
                : "Свободни места в kg.sofia.bg"}
              <NewWindowNote />
            </a>
            {settings.admissionsRegulationUrl ? (
              <a
                href={settings.admissionsRegulationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill-outline"
              >
                <ArrowSquareOutIcon
                  className="size-5 shrink-0"
                  aria-hidden="true"
                />
                Наредба за прием
                <NewWindowNote />
              </a>
            ) : null}
          </div>
        }
      >
        <p>
          {settings.freePlacesUrl
            ? "Вижте актуалните свободни места в нашата детска градина в системата на Столична община kg.sofia.bg."
            : "Свободните места в общинските детски градини се обявяват в системата на Столична община kg.sofia.bg. Изберете ДГ № 52 „Илинденче“ от списъка с градини."}
        </p>
        <p className="type-meta">
          Според Наредбата за прием броят на свободните места се обновява всяка
          седмица.
        </p>
      </Callout>
    </section>
  );

  const portalCallout = (
    <Callout
      title="Информационна система ИСОДЗ (kg.sofia.bg)"
      action={
        <a
          href={settings.admissionsPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill"
        >
          <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
          Към kg.sofia.bg
          <NewWindowNote />
        </a>
      }
    >
      <p>
        Подайте кандидатура за звено Ясла или звено Детска градина и следете
        графика на класиранията.
      </p>
      <p className="type-meta">Електронно кандидатстване · Столична община</p>
    </Callout>
  );

  const topCallout = (
    <div className="space-y-6">
      {freePlacesCallout}
      {portalCallout}
    </div>
  );

  const aside = (
    <>
      <SidePanel title="Следваща стъпка при класиране">
        <p>
          Вижте пълния списък с медицински изследвания и административни
          документи за записване в Сграда 1.
        </p>
        <SideLinks
          items={[
            {
              label: "Документи при постъпване",
              href: "/za-roditelite/dokumenti-pri-postapvane",
            },
            {
              label: "Образци и споразумение (PDF)",
              href: "/dokumenti/dokumenti-pri-postapvane",
            },
          ]}
        />
      </SidePanel>

      <SidePanel title="Въпроси за приема">
        <p>
          Администрацията в {settings.building1.label} (
          {settings.building1.address}) е на Ваше разположение.
        </p>
        <p>
          <a href={toTelHref(settings.building1.phone)} className={CONTACT_LINK}>
            <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
            {settings.building1.phone}
          </a>
        </p>
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "За родителите" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
