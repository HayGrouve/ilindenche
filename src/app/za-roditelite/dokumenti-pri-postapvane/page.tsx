import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  FileArrowDownIcon,
  FileTextIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dokumenti-pri-postapvane");
  return {
    title: page?.title ?? "Документи при постъпване",
    description:
      page?.seoDescription ??
      "Списък с административни документи и медицински изследвания при постъпване в ДГ № 52 „Илинденче“.",
    alternates: { canonical: "/za-roditelite/dokumenti-pri-postapvane" },
  };
}

export default function DokumentiPriPostapvanePage() {
  const page = getStaticPageBySlug("dokumenti-pri-postapvane");
  if (!page) {
    notFound();
  }

  const aside = (
    <>
      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Изтеглете образците
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Всички актуални бланки и Споразумението за възпитание и обучение са
          налични за изтегляне в библиотеката с документи.
        </p>
        <div className="flex flex-col gap-2.5 pt-1">
          <Link
            href="/dokumenti/dokumenti-pri-postapvane"
            className="btn-pill w-full text-sm"
          >
            <FileArrowDownIcon weight="bold" className="size-4" aria-hidden="true" />
            Документи при постъпване (PDF)
          </Link>
          <Link
            href="/dokumenti/blanki"
            className="btn-pill-outline w-full text-sm"
          >
            <FileTextIcon weight="bold" className="size-4" aria-hidden="true" />
            Бланки за отсъствие
          </Link>
        </div>
      </div>

      <nav
        aria-label="Свързани страници за родителите"
        className="card-dvor p-5 shadow-xs"
      >
        <h2 className="mb-3 text-base font-bold text-foreground">
          Полезно преди първия ден
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "Прием (ИСОДЗ / kg.sofia.bg)", href: "/za-roditelite/priem" },
            { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
            { label: "Седмично меню", href: "/sedmichno-menyu" },
            { label: "Контакти и работно време", href: "/kontakti" },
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
      sectionLabel="За родителите"
      breadcrumbs={[
        { label: "За родителите", href: "/za-roditelite/priem" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
