import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { DocumentLibrary } from "@/components/documents/DocumentLibrary";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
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
  openGraph: pageOpenGraph({ path: "/dokumenti" }),
};

export default function DocumentsPage() {
  const documents = getAllDocuments({ includeArchived: true });
  const activeCounts = getDocumentCategoryCounts(false);
  const totalCounts = getDocumentCategoryCounts(true);
  const settings = getSiteSettings();

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Документи" }]}
          title="Документи"
          lead="Тук ще откриете актуалните официални документи, бланки за родители, бюджетни отчети и записи на Обществения съвет на ДГ № 52 „Илинденче“. Използвайте търсачката или изберете категория документи."
        />
      </InnerPageBand>

      <div className={PAGE_CONTAINER}>
        <DocumentLibrary
          className={PAGE_BODY_GAP}
          documents={documents}
          activeCounts={activeCounts}
          totalCounts={totalCounts}
          activeCategory={null}
          siteInfo={{
            email: settings.email,
            building1Address: settings.building1.address,
          }}
        />
      </div>
    </div>
  );
}
