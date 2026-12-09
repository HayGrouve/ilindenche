import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  BuildingsIcon,
  ClockIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import {
  getAllGroups,
  getSiteSettings,
  getStaticPageBySlug,
} from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("koi-sme-nie");
  return {
    title: page?.title ?? "Кои сме ние",
    description:
      page?.seoDescription ??
      "Представяне на ДГ № 52 „Илинденче“ – Сграда 1 и Сграда 2, образователна среда и грижа за децата в Ясла и Детска градина.",
    alternates: { canonical: "/za-nas/koi-sme-nie" },
  };
}

export default function KoiSmeNiePage() {
  const page = getStaticPageBySlug("koi-sme-nie");
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();
  const groups = getAllGroups();

  const aside = (
    <>
      <div className="card-dvor p-5 shadow-xs">
        <h2 className="mb-3 text-base font-bold text-foreground">
          Накратко за градината
        </h2>
        <dl className="space-y-3 text-sm">
          <div className="flex items-start gap-2.5">
            <BuildingsIcon
              weight="bold"
              className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Две сгради
              </dt>
              <dd className="font-medium text-foreground">
                Сграда 1 (ул. „Пловдив“ № 25) и Сграда 2 (ул. „Кукуш“ № 15)
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <UsersThreeIcon
              weight="bold"
              className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Групи и звена
              </dt>
              <dd className="font-medium text-foreground">
                {groups.length} групи в звената Ясла (1–3 г.) и Детска градина
                (3–7 г.)
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ClockIcon
              weight="bold"
              className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                Работно време
              </dt>
              <dd className="font-medium text-foreground tabular-nums">
                {settings.workingHours}
              </dd>
            </div>
          </div>
        </dl>
      </div>

      <nav
        aria-label="Свързани страници в За нас"
        className="card-dvor p-5 shadow-xs"
      >
        <h2 className="mb-3 text-base font-bold text-foreground">
          Още в раздел „За нас“
        </h2>
        <ul className="space-y-2 text-sm">
          {[
            { label: "История", href: "/za-nas/istoriya" },
            { label: "Мисия и визия", href: "/za-nas/misiya-i-viziya" },
            { label: "Екип и групи", href: "/ekip" },
            { label: "Проекти", href: "/proekti" },
            { label: "Контакти и карти", href: "/kontakti" },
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
      breadcrumbs={[{ label: "За нас" }, { label: page.title }]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
