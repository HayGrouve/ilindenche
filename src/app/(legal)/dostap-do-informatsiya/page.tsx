import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import {
  ArrowSquareOutIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react/dist/ssr";
import {
  NewWindowNote,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dostap-do-informatsiya");
  return {
    title: page?.title ?? "Достъп до обществена информация (ЗДОИ)",
    description:
      page?.subtitle ??
      "Условия и ред за подаване на заявления за достъп до обществена информация (ЗДОИ) в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/dostap-do-informatsiya" },
    openGraph: pageOpenGraph({ path: "/dostap-do-informatsiya" }),
  };
}

export default function DostapDoInformatsiyaPage() {
  const page = getStaticPageBySlug("dostap-do-informatsiya");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const aside = (
    <>
      <SidePanel title="Подаване на заявление по ЗДОИ">
        <p>
          Законов срок за произнасяне: <strong>до 14 дни</strong> (чл. 28, ал.
          1 от ЗДОИ). Не се изисква КЕП при подаване по имейл.
        </p>
        <a
          href={`mailto:${settings.email}?subject=${encodeURIComponent("Заявление по ЗДОИ – ДГ № 52 „Илинденче“")}`}
          className="btn-pill w-full"
        >
          <EnvelopeSimpleIcon className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            Подайте по имейл ({settings.email})
          </span>
        </a>
        <p>
          <a
            href="https://pitay.government.bg/"
            target="_blank"
            rel="noopener noreferrer"
            className="link-text"
          >
            Платформа{" "}
            <span className="whitespace-nowrap">
              pitay.government.bg
              <ArrowSquareOutIcon
                className="ml-1 inline size-4 align-text-bottom"
                aria-hidden="true"
              />
            </span>
            <NewWindowNote />
          </a>
        </p>
      </SidePanel>

      <SidePanel title="Публикувани документи">
        <p>
          Вътрешните правила по ЗДОИ, бюджетните отчети и актовете на детската
          градина са свободно достъпни онлайн.
        </p>
        <SideLinks
          items={[
            {
              label: "Документи в категория „ЗДОИ“",
              href: "/dokumenti/dostap-do-informatsiya",
            },
            { label: "Всички публични документи", href: "/dokumenti" },
          ]}
        />
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[{ label: "Прозрачност" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
