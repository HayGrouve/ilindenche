import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("dneven-rezhim");
  return {
    title: page?.title ?? "Дневен режим",
    description:
      page?.subtitle ??
      "Дневен режим и часово разписание за звено Ясла и звено Детска градина в ДГ № 52 „Илинденче“.",
    alternates: { canonical: "/za-roditelite/dneven-rezhim" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/dneven-rezhim" }),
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
      <SidePanel title="Работно време">
        <p className="font-bold tabular-nums">{settings.workingHours}</p>
        <p>
          Приемът на децата сутрин е до 08:30 ч. (08:20 ч. за Ясла), за да
          започне денят спокойно за цялата група.
        </p>
      </SidePanel>

      {/* The page's one marigold highlight (ink text only) */}
      <div className="rounded-2xl bg-brand-accent p-6 text-foreground shadow-soft">
        <h2 className="type-lead font-bold">Седмично меню</h2>
        <p className="mt-2">
          Вижте актуалното меню за закуска, обяд и следобедна закуска в Детска
          градина и Ясла.
        </p>
        <Link href="/sedmichno-menyu" className="btn-pill mt-4 w-full">
          Седмично меню
        </Link>
      </div>

      <SidePanel title="Още за родителите" navLabel="Свързани страници за родителите">
        <SideLinks
          items={[
            { label: "Празничен календар", href: "/za-roditelite/praznichen-kalendar" },
            { label: "Родителски срещи", href: "/za-roditelite/roditelski-sreshti" },
            { label: "Бланки за отсъствие", href: "/dokumenti/blanki" },
          ]}
        />
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[
        { label: "За родителите" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
