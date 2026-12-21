import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import {
  ArrowSquareOutIcon,
  EnvelopeSimpleIcon,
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

const TERM = "type-meta text-muted-foreground";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("deklaratsiya-za-dostapnost");
  return {
    title: page?.title ?? "Декларация за достъпност",
    description:
      page?.subtitle ??
      "Декларация за достъпност на сайта на ДГ № 52 „Илинденче“ (ilindenche.net) съгласно чл. 58в от ЗЕУ, EN 301 549 V3.2.1 (WCAG 2.1 AA) и процедурата пред МИДТ.",
    alternates: { canonical: "/deklaratsiya-za-dostapnost" },
    openGraph: pageOpenGraph({ path: "/deklaratsiya-za-dostapnost" }),
  };
}

export default function DeklaratsiyaZaDostapnostPage() {
  const page = getStaticPageBySlug("deklaratsiya-za-dostapnost");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <Callout title="Статус: Частично съответствие · Надзорен орган: МИДТ">
      <p className="max-w-[68ch]">
        Отговаряме на сигнали за достъпност в срок до 1 месец. При нужда от
        достъпен формат на документ се свържете с нас по имейл или телефон.
      </p>
      <p className="type-meta">
        EN 301 549 V3.2.1 · WCAG 2.1 AA · чл. 58в от ЗЕУ
      </p>
    </Callout>
  );

  const aside = (
    <>
      {/* Kindergarten feedback contact */}
      <SidePanel title="Обратна връзка и сигнали">
        <p>
          Ако срещнете затруднения с достъпността на сайта, моля, пишете ни или
          се обадете:
        </p>
        <ul className="space-y-1.5">
          <li>
            <a href={`mailto:${settings.email}`} className={CONTACT_LINK}>
              <EnvelopeSimpleIcon className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{settings.email}</span>
            </a>
          </li>
          <li>
            <a href={toTelHref(settings.building1.phone)} className={CONTACT_LINK}>
              <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
              {settings.building1.phone}
            </a>
          </li>
        </ul>
        <p>
          Срок за отговор от ДГ № 52 „Илинденче“: <strong>до 1 месец</strong>.
        </p>
      </SidePanel>

      {/* МИДТ enforcement contact */}
      <SidePanel title="Министерство на иновациите и дигиталната трансформация (МИДТ)">
        <p>Процедура по прилагане (чл. 58г ЗЕУ)</p>
        <dl className="space-y-3">
          <div>
            <dt className={TERM}>Официален портал</dt>
            <dd>
              <a
                href="https://midt.gov.bg/"
                target="_blank"
                rel="noopener noreferrer"
                className={CONTACT_LINK}
              >
                <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
                midt.gov.bg
                <NewWindowNote />
              </a>
            </dd>
          </div>
          <div>
            <dt className={TERM}>Електронна поща</dt>
            <dd>
              <a href="mailto:docs@midt.government.bg" className={CONTACT_LINK}>
                <EnvelopeSimpleIcon className="size-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  docs@midt.government.bg
                </span>
              </a>
            </dd>
          </div>
          <div>
            <dt className={TERM}>Телефон за сигнали за достъпност</dt>
            <dd>
              <a href="tel:+35929492119" className={CONTACT_LINK}>
                <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                +359 2 949 2119
              </a>
            </dd>
          </div>
          <div>
            <dt className={TERM}>Сигурно електронно връчване (ССЕВ)</dt>
            <dd>
              <a
                href="https://edelivery.egov.bg/"
                target="_blank"
                rel="noopener noreferrer"
                className={CONTACT_LINK}
              >
                <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
                edelivery.egov.bg
                <NewWindowNote />
              </a>
            </dd>
          </div>
          <div>
            <dt className={TERM}>Пощенски адрес</dt>
            <dd>гр. София 1000, ул. „Княз Александър I“ № 12</dd>
          </div>
        </dl>
      </SidePanel>

      <SidePanel title="Правна информация" navLabel="Правна информация">
        <SideLinks
          items={[
            { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
            { label: "Политика за лични данни", href: "/politika-za-lichni-danni" },
            { label: "Общи условия", href: "/obshti-usloviya" },
            { label: "Карта на сайта", href: "/karta-na-sayta" },
          ]}
        />
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "Правна информация" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      topCallout={topCallout}
      aside={aside}
    />
  );
}
