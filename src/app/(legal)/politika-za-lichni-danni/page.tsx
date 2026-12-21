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

const DPO_TITLE = "Длъжностно лице по защита на данните";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("politika-za-lichni-danni");
  return {
    title: page?.title ?? "Политика за лични данни",
    description:
      page?.subtitle ??
      "Политика за защита на личните данни на ДГ № 52 „Илинденче“ – София, без проследяващи бисквитки и външни тракери.",
    alternates: { canonical: "/politika-za-lichni-danni" },
    openGraph: pageOpenGraph({ path: "/politika-za-lichni-danni" }),
  };
}

export default function PolitikaZaLichniDanniPage() {
  const page = getStaticPageBySlug("politika-za-lichni-danni");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const topCallout = (
    <Callout title="Този уебсайт не използва проследяващи или рекламни бисквитки">
      <p className="max-w-[68ch]">
        Съгласно чл. 4а, ал. 4 от ЗЕТ не се изисква банер за съгласие с
        бисквитки. Външните карти се зареждат единствено след Ваше изрично
        натискане.
      </p>
    </Callout>
  );

  const aside = (
    <>
      <SidePanel title={DPO_TITLE}>
        {/* Until a name is entered, the settings hold only the title. */}
        {settings.dpo.name !== DPO_TITLE ? (
          <p className="font-bold">{settings.dpo.name}</p>
        ) : null}
        <ul className="space-y-1.5">
          <li>
            <a href={`mailto:${settings.dpo.email}`} className={CONTACT_LINK}>
              <EnvelopeSimpleIcon className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{settings.dpo.email}</span>
            </a>
          </li>
          {settings.dpo.phone ? (
            <li>
              <a href={toTelHref(settings.dpo.phone)} className={CONTACT_LINK}>
                <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                {settings.dpo.phone}
              </a>
            </li>
          ) : null}
        </ul>
      </SidePanel>

      <SidePanel title="Надзорен орган">
        <p>
          Комисия за защита на личните данни (КЗЛД), гр. София 1592, бул.
          „Проф. Цветан Лазаров“ № 2
        </p>
        <p>
          <a
            href="https://www.cpdp.bg/"
            target="_blank"
            rel="noopener noreferrer"
            className={CONTACT_LINK}
          >
            <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
            cpdp.bg
            <NewWindowNote />
          </a>
        </p>
      </SidePanel>

      <SidePanel title="Правна информация" navLabel="Правна информация">
        <SideLinks
          items={[
            { label: "Декларация за достъпност", href: "/deklaratsiya-za-dostapnost" },
            { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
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
