import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr";
import { DocumentLibrary } from "@/components/documents/DocumentLibrary";
import { MarkdownProse } from "@/components/pages/MarkdownProse";
import { formatBgShortDate } from "@/components/pages/format-bg";
import {
  Callout,
  InnerPageBand,
  NewWindowNote,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import {
  getAllDocuments,
  getDocumentCategoryCounts,
  getSiteSettings,
  getStaticPageBySlug,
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

/** Staff edit this text in TinaCMS as the page „Профил на купувача“. */
const BUYER_PROFILE_PAGE_SLUG = "profil-na-kupuvacha";

function getCategoryPage(category: DocumentCategory) {
  return category === "profil-na-kupuvacha"
    ? getStaticPageBySlug(BUYER_PROFILE_PAGE_SLUG)
    : null;
}

/** „Профил на купувача“: the ЦАИС ЕОП link, then the CMS page text. */
function BuyerProfileIntro({
  body,
  caisEopUrl,
  eik,
  shortName,
}: {
  body?: string;
  caisEopUrl: string;
  eik: string;
  shortName: string;
}) {
  return (
    <div className="min-w-0">
      <Callout
        title={<>Обществени поръчки на {shortName}</>}
        action={
          <a
            href={caisEopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pill"
          >
            <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
            Отворете профила в ЦАИС ЕОП
            <NewWindowNote />
          </a>
        }
      >
        <p className="tabular-nums">
          ЕИК: <strong className="font-bold">{eik}</strong>
        </p>
        <p className="type-meta">ЦАИС ЕОП · чл. 36а от ЗОП</p>
      </Callout>
      {body ? (
        <MarkdownProse content={body} className="mt-10 max-w-3xl" />
      ) : null}
    </div>
  );
}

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
    description:
      getCategoryPage(category)?.subtitle ?? CATEGORY_DESCRIPTIONS[category],
    alternates: {
      canonical: `/dokumenti/${category}`,
    },
    openGraph: pageOpenGraph({ path: `/dokumenti/${category}` }),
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
  const buyerProfilePage = getCategoryPage(category);

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Документи", href: "/dokumenti" }, { label }]}
          title={label}
          lead={buyerProfilePage?.subtitle ?? CATEGORY_DESCRIPTIONS[category]}
          meta={
            buyerProfilePage?.updatedAt
              ? `Обновено: ${formatBgShortDate(buyerProfilePage.updatedAt)}`
              : null
          }
        />
      </InnerPageBand>

      <div className={PAGE_CONTAINER}>
        <DocumentLibrary
          className={PAGE_BODY_GAP}
          documents={documents}
          activeCounts={activeCounts}
          totalCounts={totalCounts}
          activeCategory={category}
          siteInfo={{
            email: settings.email,
            building1Address: settings.building1.address,
          }}
          categoryIntro={
            category === "profil-na-kupuvacha" ? (
              <BuyerProfileIntro
                body={buyerProfilePage?.body}
                caisEopUrl={settings.caisEopUrl}
                eik={settings.eik}
                shortName={settings.shortName}
              />
            ) : undefined
          }
        />
      </div>
    </div>
  );
}
