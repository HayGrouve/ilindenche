import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("obshti-usloviya");
  return {
    title: page?.title ?? "Общи условия",
    description:
      page?.seoDescription ??
      "Общи условия за ползване на официалния уебсайт на Общинска детска градина № 52 „Илинденче“ – София.",
    alternates: { canonical: "/obshti-usloviya" },
  };
}

export default function ObshtiUsloviyaPage() {
  const page = getStaticPageBySlug("obshti-usloviya");
  if (!page) {
    notFound();
  }

  const aside = (
    <nav aria-label="Правна информация" className="card-dvor p-5 shadow-xs">
      <h2 className="mb-3 text-base font-bold text-foreground">
        Правна информация
      </h2>
      <ul className="space-y-2.5 text-sm">
        {[
          { label: "Декларация за достъпност", href: "/deklaratsiya-za-dostapnost" },
          { label: "Политика за лични данни", href: "/politika-za-lichni-danni" },
          { label: "Достъп до информация (ЗДОИ)", href: "/dostap-do-informatsiya" },
          { label: "Карта на сайта", href: "/karta-na-sayta" },
          { label: "Контакти", href: "/kontakti" },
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
      sectionLabel="Правна информация"
      breadcrumbs={[{ label: "Правна информация" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
