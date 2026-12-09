import type { Metadata } from "next";
import { DocumentLibrary } from "@/components/documents/DocumentLibrary";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import {
  getAllDocuments,
  getDocumentCategoryCounts,
  getSiteSettings,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Документи",
  description:
    "Официални документи, правилници, бланки, бюджети, отчети, Обществен съвет, Профил на купувача и достъп до обществена информация (ЗДОИ) на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/dokumenti",
  },
};

export default function DocumentsPage() {
  const documents = getAllDocuments({ includeArchived: true });
  const activeCounts = getDocumentCategoryCounts(false);
  const totalCounts = getDocumentCategoryCounts(true);
  const settings = getSiteSettings();

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Документи" }]}
      />

      <header className="mb-10 lg:mb-14">
        <h1 className="type-h1 font-extrabold text-foreground">
          Документи
        </h1>
        <p className="mt-5 max-w-[65ch] type-lead text-foreground">
          Тук ще откриете актуалните официални документи, бланки за родители,
          бюджетни отчети и записи на Обществения съвет на ДГ № 52 „Илинденче“.
          Използвайте търсачката или изберете категория документи.
        </p>
      </header>

      <DocumentLibrary
        documents={documents}
        activeCounts={activeCounts}
        totalCounts={totalCounts}
        activeCategory={null}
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
