import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocumentLibrary } from "@/components/documents/DocumentLibrary";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import {
  getAllDocuments,
  getDocumentCategoryCounts,
  getSiteSettings,
} from "@/lib/content";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
} from "@/lib/types";

const CATEGORY_DESCRIPTIONS: Readonly<Record<DocumentCategory, string>> = {
  administrativni:
    "Правилник за дейността, стратегия за развитие, етичен кодекс и основни административни актове на ДГ № 52 „Илинденче“.",
  blanki:
    "Актуални заявления и образци за родителите на деца в звено Ясла и звено Детска градина.",
  "byudzhet-i-otcheti":
    "Утвърден делегиран бюджет и тримесечни отчети за касовото изпълнение на ДГ № 52 „Илинденче“.",
  "obshtestven-savet":
    "Състав, покани за заседания, протоколи и становища на Обществения съвет към ДГ № 52 „Илинденче“.",
  "dopalnitelni-obrazovatelni-deynosti":
    "Обявления, конкурсна документация и заповеди за допълнителните образователни дейности извън основните форми на педагогическо взаимодействие.",
  "dokumenti-pri-postapvane":
    "Необходими образци, споразумения и документи при записване и постъпване на дете в ДГ № 52 „Илинденче“.",
  "profil-na-kupuvacha":
    "Публична информация за обществените поръчки на ДГ № 52 „Илинденче“ и пряка връзка към електронната платформа ЦАИС ЕОП.",
  "dostap-do-informatsiya":
    "Вътрешни правила, образци и ред за подаване на заявления за достъп до обществена информация по ЗДОИ.",
};

function isDocumentCategory(value: string): value is DocumentCategory {
  return (DOCUMENT_CATEGORIES as readonly string[]).includes(value);
}

export const dynamicParams = false;

export function generateStaticParams(): { category: DocumentCategory }[] {
  return DOCUMENT_CATEGORIES.map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;

  if (!isDocumentCategory(category)) {
    return {
      title: "Документи",
    };
  }

  const label = DOCUMENT_CATEGORY_LABELS[category];
  return {
    title: `${label} – Документи`,
    description: CATEGORY_DESCRIPTIONS[category],
    alternates: {
      canonical: `/dokumenti/${category}`,
    },
  };
}

export default async function DocumentCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  if (!isDocumentCategory(category)) {
    notFound();
  }

  const label = DOCUMENT_CATEGORY_LABELS[category];
  const documents = getAllDocuments({ includeArchived: true });
  const activeCounts = getDocumentCategoryCounts(false);
  const totalCounts = getDocumentCategoryCounts(true);
  const settings = getSiteSettings();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Начало", href: "/" },
          { label: "Документи", href: "/dokumenti" },
          { label },
        ]}
      />

      <header className="mb-7 flex flex-col gap-2">
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          {label}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {CATEGORY_DESCRIPTIONS[category]}
        </p>
      </header>

      <DocumentLibrary
        documents={documents}
        activeCounts={activeCounts}
        totalCounts={totalCounts}
        activeCategory={category}
        siteInfo={{
          eik: settings.eik,
          email: settings.email,
          caisEopUrl: settings.caisEopUrl,
          building1Address: settings.building1.address,
        }}
      />
    </div>
  );
}
