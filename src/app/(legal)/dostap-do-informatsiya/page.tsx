import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  FolderOpenIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dostap-do-informatsiya");
  return {
    title: page?.title ?? "Достъп до обществена информация (ЗДОИ)",
    description:
      page?.seoDescription ??
      "Условия и ред за подаване на заявления за достъп до обществена информация (ЗДОИ) в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/dostap-do-informatsiya" },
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
      <div className="card-dvor space-y-4 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Подаване на заявление по ЗДОИ
        </h2>
        <div className="flex items-start gap-2 rounded-[10px] bg-[var(--brand-soft)] p-3 text-xs text-foreground">
          <ClockIcon
            weight="bold"
            className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
            aria-hidden="true"
          />
          <span>
            Законов срок за произнасяне: <strong>до 14 дни</strong> (чл. 28, ал.
            1 от ЗДОИ). Не се изисква КЕП при подаване по имейл.
          </span>
        </div>
        <div className="flex flex-col gap-2.5">
          <a
            href={`mailto:${settings.email}?subject=${encodeURIComponent("Заявление по ЗДОИ – ДГ № 52 „Илинденче“")}`}
            className="btn-pill w-full text-sm"
          >
            <EnvelopeSimpleIcon weight="bold" className="size-4" aria-hidden="true" />
            Подайте по имейл ({settings.email})
          </a>
          <a
            href="https://pitay.government.bg/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pill-outline w-full text-sm"
          >
            Платформа pitay.government.bg
            <ArrowSquareOutIcon weight="bold" className="size-4" aria-hidden="true" />
            <span className="sr-only"> (отваря се в нов прозорец)</span>
          </a>
        </div>
      </div>

      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <h2 className="text-base font-bold text-foreground">
          Публикувани документи
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Вътрешните правила по ЗДОИ, бюджетните отчети и актовете на детската
          градина са свободно достъпни онлайн.
        </p>
        <Link
          href="/dokumenti/dostap-do-informatsiya"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:underline"
        >
          <FolderOpenIcon weight="bold" className="size-4" aria-hidden="true" />
          Документи в категория „ЗДОИ“
        </Link>
        <div>
          <Link
            href="/dokumenti"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
          >
            <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
            Всички публични документи
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      sectionLabel="Прозрачност"
      breadcrumbs={[{ label: "Прозрачност" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
