import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("istoriya");
  return {
    title: page?.title ?? "История",
    description:
      page?.seoDescription ??
      "История и традиции на Общинска детска градина № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-nas/istoriya" },
  };
}

export default function IstoriyaPage() {
  const page = getStaticPageBySlug("istoriya");
  if (!page) {
    notFound();
  }

  const aside = (
    <nav
      aria-label="Свързани страници в За нас"
      className="card-dvor p-5 shadow-xs"
    >
      <h2 className="mb-3 text-base font-bold text-foreground">
        Опознайте ДГ № 52 „Илинденче“
      </h2>
      <ul className="space-y-2.5 text-sm">
        {[
          { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
          { label: "Мисия и визия", href: "/za-nas/misiya-i-viziya" },
          { label: "Екип и групи", href: "/ekip" },
          { label: "Нашите проекти", href: "/proekti" },
          { label: "Събития", href: "/sabitiya" },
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
