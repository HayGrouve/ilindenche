import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, UsersThreeIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("roditelski-sreshti");
  return {
    title: page?.title ?? "Родителски срещи",
    description:
      page?.seoDescription ??
      "График и информация за родителските срещи по групи в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/roditelski-sreshti" },
  };
}

export default function RoditelskiSreshtiPage() {
  const page = getStaticPageBySlug("roditelski-sreshti");
  if (!page) {
    notFound();
  }

  const aside = (
    <div className="card-dvor space-y-4 p-5 shadow-xs">
      <h2 className="text-base font-bold text-foreground">
        Свържете се с екипа
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Запознайте се с групите в Сграда 1 и Сграда 2 или се обърнете към нас за
        допълнителна информация.
      </p>
      <div className="flex flex-col gap-2.5">
        <Link href="/ekip" className="btn-pill w-full text-sm">
          <UsersThreeIcon weight="bold" className="size-4" aria-hidden="true" />
          Екип и групи
        </Link>
        <Link
          href="/kontakti"
          className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Контакти и приемно време
        </Link>
        <Link
          href="/dokumenti/obshtestven-savet"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
        >
          <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Обществен съвет
        </Link>
      </div>
    </div>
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
