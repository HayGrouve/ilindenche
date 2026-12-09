import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  BowlFoodIcon,
  ClockIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dneven-rezhim");
  return {
    title: page?.title ?? "Дневен режим",
    description:
      page?.seoDescription ??
      "Дневен режим и часово разписание за звено Ясла и звено Детска градина в ДГ № 52 „Илинденче“.",
    alternates: { canonical: "/za-roditelite/dneven-rezhim" },
  };
}

export default function DnevenRezhimPage() {
  const page = getStaticPageBySlug("dneven-rezhim");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();

  const aside = (
    <>
      <div className="card-dvor space-y-3 p-5 shadow-xs">
        <div className="flex items-center gap-2 text-[var(--brand)]">
          <ClockIcon weight="bold" className="size-5" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">Работно време</h2>
        </div>
        <p className="text-sm font-semibold text-foreground tabular-nums">
          {settings.workingHours}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Приемът на децата сутрин е до 08:30 ч. (08:20 ч. за Ясла), за да
          започне денят спокойно за цялата група.
        </p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-transparent bg-[var(--brand-accent)] p-5 text-[#132E20]">
        <h2 className="mb-2 text-base font-bold">Седмично меню</h2>
        <p className="mb-4 text-sm leading-relaxed text-[#132E20]/90">
          Вижте актуалното меню за закуска, обяд и следобедна закуска в Детска
          градина и Ясла.
        </p>
        <Link href="/sedmichno-menyu" className="btn-pill w-full text-sm">
          <BowlFoodIcon weight="bold" className="size-4" aria-hidden="true" />
          Отворете седмичното меню
        </Link>
      </div>

      <nav
        aria-label="Свързани страници за родителите"
        className="card-dvor p-5 shadow-xs"
      >
        <h2 className="mb-3 text-base font-bold text-foreground">
          Още за родителите
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "Празничен календар", href: "/za-roditelite/praznichen-kalendar" },
            { label: "Родителски срещи", href: "/za-roditelite/roditelski-sreshti" },
            { label: "Бланки за отсъствие", href: "/dokumenti/blanki" },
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
