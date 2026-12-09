import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, FileTextIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("misiya-i-viziya");
  return {
    title: page?.title ?? "Мисия и визия",
    description:
      page?.seoDescription ??
      "Мисия, визия и образователни ценности на ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-nas/misiya-i-viziya" },
  };
}

export default function MisiyaIViziyaPage() {
  const page = getStaticPageBySlug("misiya-i-viziya");
  if (!page) {
    notFound();
  }

  const aside = (
    <>
      <div className="card-dvor p-5 shadow-xs">
        <h2 className="mb-2 text-base font-bold text-foreground">
          Стратегически документи
        </h2>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          Пълната Стратегия за развитие (2026 – 2029 г.) и Правилникът за
          дейността са достъпни в библиотеката с официални документи.
        </p>
        <Link href="/dokumenti/administrativni" className="btn-pill w-full text-sm">
          <FileTextIcon weight="bold" className="size-4" aria-hidden="true" />
          Административни документи
        </Link>
      </div>

      <nav
        aria-label="Свързани страници в За нас"
        className="card-dvor p-5 shadow-xs"
      >
        <h2 className="mb-3 text-base font-bold text-foreground">
          Полезни връзки
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
            { label: "История", href: "/za-nas/istoriya" },
            { label: "Екип и групи", href: "/ekip" },
            { label: "Проекти", href: "/proekti" },
          ].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand)] hover:underline"
              >
                <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="За нас"
      breadcrumbs={[
        { label: "За нас", href: "/za-nas/koi-sme-nie" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
