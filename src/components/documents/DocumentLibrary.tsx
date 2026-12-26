"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowSquareOutIcon,
  CaretDownIcon,
  FileDocIcon,
  FilePdfIcon,
  FilePptIcon,
  FileTextIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
} from "@/lib/domain";
import type { DocumentRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  formatBgDateNumeric,
  formatDocumentCountBg,
} from "@/components/editorial/format-bg-date";
import {
  buildLibraryHref,
  categoryPath,
  documentMatchesQuery,
  parseSearchQuery,
} from "./document-search";

export interface DocumentLibrarySiteInfo {
  email: string;
  building1Address: string;
}

export interface DocumentLibraryProps {
  documents: readonly DocumentRecord[];
  activeCounts: Readonly<Record<DocumentCategory, number>>;
  totalCounts: Readonly<Record<DocumentCategory, number>>;
  activeCategory: DocumentCategory | null;
  siteInfo: DocumentLibrarySiteInfo;
  /** Server-rendered intro for the active category (e.g. the CMS text of
      „Профил на купувача“). Replaces the built-in statutory note. */
  categoryIntro?: React.ReactNode;
  className?: string;
}

function getDocumentFileMeta(fileUrl?: string): {
  label: string;
  Icon: typeof FilePdfIcon;
  discClass: string;
} {
  const cleanPath = fileUrl?.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (cleanPath.endsWith(".pptx") || cleanPath.endsWith(".ppt")) {
    return {
      label: "Отворете презентация",
      Icon: FilePptIcon,
      discClass: "bg-tint-honey text-ink-honey",
    };
  }
  if (cleanPath.endsWith(".docx") || cleanPath.endsWith(".doc")) {
    return {
      label: "Отворете документ",
      Icon: FileDocIcon,
      discClass: "bg-tint-sky text-ink-sky",
    };
  }
  if (cleanPath.endsWith(".pdf")) {
    return {
      label: "Отворете PDF",
      Icon: FilePdfIcon,
      discClass: "bg-tint-apricot text-ink-apricot",
    };
  }
  return {
    label: "Отворете документ",
    Icon: FileTextIcon,
    discClass: "bg-mint-strong text-brand",
  };
}

const NOTE_BLOCK =
  "flex flex-col gap-x-8 gap-y-4 rounded-2xl border border-[#EFE1BC] bg-band-warm p-6 shadow-soft md:flex-row md:items-center md:justify-between";
const NOTE_HEADING = "type-lead font-bold text-foreground";
const NOTE_TEXT = "mt-1.5 max-w-[65ch] text-foreground";
const INLINE_LINK = "link-inline";

function StatutoryNoteBanner({
  category,
  siteInfo,
}: {
  category: DocumentCategory | null;
  siteInfo: DocumentLibrarySiteInfo;
}) {
  if (category === "obshtestven-savet") {
    return (
      <section
        aria-label="Законова информация за Обществения съвет"
        className={NOTE_BLOCK}
      >
        <div className="min-w-0">
          <h2 className={NOTE_HEADING}>
            Обществен съвет към ДГ № 52 „Илинденче“
          </h2>
          <p className={NOTE_TEXT}>
            Общественият съвет е орган за подпомагане развитието на детската
            градина и за граждански контрол на управлението ѝ съгласно чл. 269
            от Закона за предучилищното и училищното образование (ЗПУО). Тук
            публикуваме състава, поканите за заседания, протоколите и
            становищата на съвета.
          </p>
        </div>
      </section>
    );
  }

  if (category === "dostap-do-informatsiya") {
    return (
      <section
        aria-label="Информация за подаване на заявления по ЗДОИ"
        className={NOTE_BLOCK}
      >
        <div className="min-w-0">
          <h2 className={NOTE_HEADING}>
            Достъп до обществена информация (ЗДОИ)
          </h2>
          <p className={NOTE_TEXT}>
            Заявления по ЗДОИ се приемат в деловодството на Сграда 1 (
            {siteInfo.building1Address}), на електронна поща{" "}
            <a href={`mailto:${siteInfo.email}`} className={INLINE_LINK}>
              {siteInfo.email}
            </a>{" "}
            или електронно чрез платформата{" "}
            <a
              href="https://pitay.government.bg/"
              target="_blank"
              rel="noopener noreferrer"
              className={INLINE_LINK}
            >
              pitay.government.bg
              <span className="sr-only"> (отваря се в нов прозорец)</span>
            </a>
            .
          </p>
        </div>
        <Link
          href="/dostap-do-informatsiya"
          className="btn-pill-outline shrink-0 self-start whitespace-nowrap md:self-center"
        >
          Ред за подаване
        </Link>
      </section>
    );
  }

  return null;
}

/** Below `lg`: tactile wrapping pills with a 3:1 edge; from `lg`: clean pill
    rows inside the sticky courtyard sidebar card. */
const CATEGORY_LINK =
  "group flex min-h-11 items-center justify-between gap-3 rounded-pill border px-4 py-1.5 leading-snug transition-[color,background-color,border-color,transform] active:scale-[0.98] motion-reduce:active:scale-100 lg:border-transparent lg:py-2";
const CATEGORY_LINK_ON =
  "border-brand bg-brand font-bold text-white lg:border-brand";
const CATEGORY_LINK_OFF =
  "border-input bg-white font-medium text-foreground hover:bg-mint-strong lg:bg-transparent lg:hover:bg-brand-soft lg:hover:text-brand";

function CategoryLink({
  href,
  label,
  count,
  current,
}: {
  href: string;
  label: string;
  /** `null` hides the badge (a category with no entries at all). */
  count: number | null;
  current: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        CATEGORY_LINK,
        current ? CATEGORY_LINK_ON : CATEGORY_LINK_OFF
      )}
    >
      <span className="min-w-0">{label}</span>
      {count === null ? null : (
        <span
          className={cn(
            "inline-flex min-w-7 shrink-0 items-center justify-center rounded-pill px-2 py-0.5 type-fine font-semibold tabular-nums transition-colors",
            current
              ? "bg-white/15 text-white"
              : "bg-brand-soft text-muted-foreground group-hover:bg-white/75 group-hover:text-foreground lg:group-hover:bg-mint-strong lg:group-hover:text-brand"
          )}
        >
          {count}
        </span>
      )}
    </Link>
  );
}


/** How long typing settles before the search is written to the URL. */
const URL_SYNC_DELAY_MS = 300;

/**
 * Marks the parts of the server-rendered (unfiltered) library that a shared
 * `?q=` / `?archive=1` link would otherwise flash before hydration.
 */
const URL_PENDING_ATTR = "data-doc-url-pending";
const URL_PENDING_STYLE_ID = "doc-url-pending-style";

/** Fail-safe: the hidden results show again after this long, even if the
    page's JavaScript never loads (blocked or failed chunks). */
const URL_PENDING_MAX_MS = 2500;

/**
 * Runs while the HTML is parsed, before the fallback below paints: when the
 * URL carries a filter, hide the unfiltered results until the client view
 * reads the URL (see `DocumentLibraryFromUrl`). Adds a `<style>` to `<head>`
 * rather than touching a React-rendered element, so hydration is unaffected.
 * The script itself removes the style after `URL_PENDING_MAX_MS`, so the
 * results never stay hidden when hydration fails.
 */
const URL_PENDING_SCRIPT = `try{var p=new URLSearchParams(location.search);if(p.get("q")||p.get("archive")==="1"){var s=document.createElement("style");s.id="${URL_PENDING_STYLE_ID}";s.textContent="[${URL_PENDING_ATTR}]{visibility:hidden}";document.head.appendChild(s);setTimeout(function(){s.remove()},${URL_PENDING_MAX_MS})}}catch(e){}`;

/**
 * Document library: categories, search and the archive switch. The search
 * (`q`) and archive (`archive=1`) state live in the URL, so a search can be
 * linked and survives switching category. `useSearchParams` makes this part
 * client-rendered on the static pages, so the Suspense fallback renders the
 * same library with no filters (complete, crawlable HTML).
 */
export function DocumentLibrary(props: DocumentLibraryProps) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: URL_PENDING_SCRIPT }} />
      <React.Suspense
        fallback={
          <DocumentLibraryView
            {...props}
            initialQuery=""
            initialShowArchived={false}
            syncToUrl={false}
            urlPending
          />
        }
      >
        <DocumentLibraryFromUrl {...props} />
      </React.Suspense>
    </>
  );
}

function DocumentLibraryFromUrl(props: DocumentLibraryProps) {
  const searchParams = useSearchParams();
  React.useEffect(() => {
    document.getElementById(URL_PENDING_STYLE_ID)?.remove();
  }, []);
  return (
    <DocumentLibraryView
      {...props}
      initialQuery={searchParams?.get("q") ?? ""}
      initialShowArchived={searchParams?.get("archive") === "1"}
      syncToUrl
    />
  );
}

function useUrlSync(
  enabled: boolean,
  state: { query: string; showArchived: boolean }
) {
  const router = useRouter();
  const pathname = usePathname();
  const { query, showArchived } = state;
  const isFirstRun = React.useRef(true);

  React.useEffect(() => {
    if (!enabled) return;
    // The URL already holds the initial state.
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const href = buildLibraryHref(pathname ?? window.location.pathname, {
        query,
        showArchived,
      });
      if (href !== `${window.location.pathname}${window.location.search}`) {
        router.replace(href, { scroll: false });
      }
    }, URL_SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, router, pathname, query, showArchived]);
}

interface DocumentLibraryViewProps extends DocumentLibraryProps {
  initialQuery: string;
  initialShowArchived: boolean;
  syncToUrl: boolean;
  /** Server fallback: results are hidden while a URL filter is pending. */
  urlPending?: boolean;
}

function DocumentLibraryView({
  documents,
  activeCounts,
  totalCounts,
  activeCategory,
  siteInfo,
  categoryIntro,
  className,
  initialQuery,
  initialShowArchived,
  syncToUrl,
  urlPending = false,
}: DocumentLibraryViewProps) {
  const pendingProps = urlPending ? { [URL_PENDING_ATTR]: "" } : {};
  const [query, setQuery] = React.useState(initialQuery);
  const [showArchived, setShowArchived] = React.useState(initialShowArchived);
  useUrlSync(syncToUrl, { query, showArchived });

  const filterState = { query, showArchived };
  const hrefFor = (category: DocumentCategory | null) =>
    buildLibraryHref(categoryPath(category), filterState);

  const counts = showArchived ? totalCounts : activeCounts;
  const allCount = React.useMemo(
    () =>
      DOCUMENT_CATEGORIES.reduce((sum, category) => sum + counts[category], 0),
    [counts]
  );

  // Documents scoped to current category (both active and archived)
  const categoryScopedDocuments = React.useMemo(() => {
    if (!activeCategory) {
      return documents;
    }
    return documents.filter((doc) => doc.category === activeCategory);
  }, [documents, activeCategory]);

  const trimmedQuery = query.trim();
  const terms = React.useMemo(() => parseSearchQuery(query), [query]);
  const hasQuery = terms.length > 0;

  const matchingInScope = React.useMemo(
    () =>
      categoryScopedDocuments.filter((doc) => documentMatchesQuery(doc, terms)),
    [categoryScopedDocuments, terms]
  );

  // Archived documents in this category that match the search (all of
  // them while the search is empty): the „скрити архивни“ note and the
  // switch badge count only what the switch would actually add.
  const archivedCountInScope = React.useMemo(
    () => matchingInScope.filter((doc) => doc.archived).length,
    [matchingInScope]
  );

  const filteredDocuments = React.useMemo(
    () => matchingInScope.filter((doc) => showArchived || !doc.archived),
    [matchingInScope, showArchived]
  );

  // Hidden archived matches here, and matches in the other categories, so an
  // empty result can point somewhere useful.
  const archivedMatchesInScope = showArchived ? 0 : archivedCountInScope;

  const matchesInOtherCategories = React.useMemo(() => {
    if (!hasQuery || activeCategory === null) {
      return 0;
    }
    return documents.filter(
      (doc) =>
        doc.category !== activeCategory &&
        (showArchived || !doc.archived) &&
        documentMatchesQuery(doc, terms)
    ).length;
  }, [documents, activeCategory, hasQuery, showArchived, terms]);

  const hasActiveFilters = hasQuery || showArchived;

  // A category with no entries at all that has its own intro (e.g. „Профил
  // на купувача“) shows just the intro, without an empty search.
  const showSearch = !(
    activeCategory !== null &&
    totalCounts[activeCategory] === 0 &&
    categoryIntro
  );

  // While searching, each badge counts the matches in that category (what
  // following the link would show), not every document in it.
  const queryCounts = React.useMemo(() => {
    if (!hasQuery) return null;
    const byCategory = Object.fromEntries(
      DOCUMENT_CATEGORIES.map((category) => [category, 0])
    ) as Record<DocumentCategory, number>;
    for (const doc of documents) {
      if ((showArchived || !doc.archived) && documentMatchesQuery(doc, terms)) {
        byCategory[doc.category] += 1;
      }
    }
    return byCategory;
  }, [documents, hasQuery, showArchived, terms]);

  const categoryCount = (category: DocumentCategory) =>
    totalCounts[category] === 0
      ? null
      : (queryCounts ?? counts)[category];
  const allBadgeCount = queryCounts
    ? DOCUMENT_CATEGORIES.reduce((sum, category) => sum + queryCounts[category], 0)
    : allCount;

  const resetFilters = () => {
    setQuery("");
    setShowArchived(false);
  };

  const categoryItems = (
    <>
      <li className="max-w-full">
        <CategoryLink
          href={hrefFor(null)}
          label="Всички документи"
          count={allBadgeCount}
          current={activeCategory === null}
        />
      </li>
      {DOCUMENT_CATEGORIES.map((category) => (
        <li key={category} className="max-w-full">
          <CategoryLink
            href={hrefFor(category)}
            label={DOCUMENT_CATEGORY_LABELS[category]}
            count={categoryCount(category)}
            current={activeCategory === category}
          />
        </li>
      ))}
    </>
  );

  const otherCategoriesNote =
    matchesInOtherCategories === 1
      ? "намерен е 1 документ в друга категория"
      : `намерени са ${formatDocumentCountBg(matchesInOtherCategories)} в други категории`;

  return (
    <div
      className={cn(
        "grid grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)]",
        className
      )}
    >
      {/* Categories from `md`: tactile wrapping pills, then a warm sticky
          courtyard card from lg. Below `md` they sit in a disclosure under
          the search (see the main column). */}
      <nav
        aria-labelledby="document-categories-heading"
        className="hidden min-w-0 md:block lg:sticky lg:top-24 lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-4 lg:shadow-soft"
      >
        <h2
          id="document-categories-heading"
          className="type-meta font-bold text-muted-foreground lg:px-4 lg:pt-1"
        >
          Категории документи
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-1">
          {categoryItems}
        </ul>
      </nav>

      {/* Main column: statutory note, search tool, document rows. Below `md`
          the search comes first, then the collapsible categories. */}
      <div className="flex min-w-0 flex-col gap-8">
        {categoryIntro ?? (
          <StatutoryNoteBanner category={activeCategory} siteInfo={siteInfo} />
        )}

        {/* Search & archive tool */}
        {showSearch ? (
          <div className="card-dvor order-first p-5 sm:p-6 md:order-none">
            <div>
              <label
                htmlFor="document-search-input"
                className="mb-1.5 block font-semibold text-foreground"
              >
                Търсене в документите
              </label>
              <div className="relative flex items-center">
                <MagnifyingGlassIcon
                  className="pointer-events-none absolute left-3.5 size-5 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="document-search-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="напр. правилник, заявление"
                  aria-label="Търсене в документите по ключова дума"
                  autoComplete="off"
                  className={cn(
                    "pl-11 text-ellipsis [&::-webkit-search-cancel-button]:hidden",
                    query.length > 0 ? "pr-12" : "pr-3"
                  )}
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Изчистете търсенето"
                    className="group absolute right-0 inline-grid size-11 place-items-center rounded-pill text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span className="grid size-8 place-items-center rounded-pill transition-colors group-hover:bg-brand-soft">
                      <XIcon className="size-4" aria-hidden="true" />
                    </span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Live results summary */}
            <p
              {...pendingProps}
              aria-live="polite"
              className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-foreground tabular-nums"
            >
              <span
                className={cn(
                  "inline-flex items-center rounded-pill px-3 py-0.5 type-meta font-semibold",
                  filteredDocuments.length === 0
                    ? "bg-tint-honey text-ink-honey"
                    : "bg-mint-strong text-foreground"
                )}
              >
                {filteredDocuments.length === 0
                  ? "Няма намерени документи"
                  : `Показани: ${formatDocumentCountBg(filteredDocuments.length)}`}
              </span>
              {hasQuery ? (
                <span className="type-meta text-foreground">
                  за „<span className="font-semibold">{trimmedQuery}</span>“
                </span>
              ) : null}
              {!showArchived && archivedCountInScope > 0 ? (
                <span className="type-meta text-muted-foreground">
                  (скрити архивни: {archivedCountInScope})
                </span>
              ) : null}
            </p>

            {/* „Покажете архивни“ switch, then the reset link. The link is
                always there (disabled while nothing is filtered), so nothing
                moves when it becomes available. */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-border/80 pt-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-3.5">
                <span
                  id="show-archived-label"
                  className="inline-flex items-center gap-2 font-semibold text-foreground"
                >
                  <span>Покажете архивни</span>
                  {!showArchived && archivedCountInScope > 0 ? (
                    <span
                      {...pendingProps}
                      className="inline-flex min-w-6 items-center justify-center rounded-pill bg-tint-honey px-2 py-0.5 type-fine font-semibold text-ink-honey tabular-nums"
                    >
                      {archivedCountInScope}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showArchived}
                  aria-labelledby="show-archived-label"
                  onClick={() => setShowArchived((prev) => !prev)}
                  className={cn(
                    "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 px-0.5 transition-colors",
                    showArchived
                      ? "border-brand bg-brand"
                      : "border-muted-foreground bg-white"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none block size-5 rounded-full transition-transform",
                      showArchived
                        ? "translate-x-5 bg-white"
                        : "translate-x-0 bg-muted-foreground"
                    )}
                  />
                </button>
              </label>

              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="link-text"
              >
                Изчистете филтрите
              </button>
            </div>
          </div>
        ) : null}

        {/* Categories below `md`: one disclosure right under the search. */}
        <details className="group card-dvor order-first md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="block type-meta font-bold text-muted-foreground">
                Категории документи
              </span>
              <span className="block font-semibold text-foreground">
                {activeCategory
                  ? DOCUMENT_CATEGORY_LABELS[activeCategory]
                  : "Всички документи"}
              </span>
            </span>
            <CaretDownIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>
          <nav aria-label="Категории документи">
            <ul className="flex flex-wrap gap-2 border-t border-border/80 px-5 py-4">
              {categoryItems}
            </ul>
          </nav>
        </details>

        {/* Document rows OR empty state */}
        {!showSearch ? null : filteredDocuments.length === 0 ? (
          <section
            {...pendingProps}
            aria-label="Няма намерени документи"
            className="card-dvor p-6 sm:p-8"
          >
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey"
              >
                <MagnifyingGlassIcon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="type-h3 font-bold text-foreground">
                  {hasQuery && matchesInOtherCategories > 0
                    ? `Няма резултати в тази категория – ${otherCategoriesNote}`
                    : "Не открихме документи по зададените критерии"}
                </h2>
                <p className="mt-2.5 max-w-[65ch] text-foreground">
                  {hasQuery
                    ? archivedMatchesInScope > 0
                      ? "Търсените думи се срещат в архивни документи. Включете „Покажете архивни“, за да ги видите."
                      : matchesInOtherCategories > 0
                        ? "Отворете резултатите във всички категории – търсенето се запазва."
                        : "Опитайте с друга ключова дума или изчистете филтрите, за да видите всички налични документи."
                    : archivedCountInScope > 0 && !showArchived
                      ? "В тази категория документи има само архивни записи. Включете „Покажете архивни“, за да ги разгледате."
                      : "В тази категория документи все още няма публикувани записи."}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {hasQuery && matchesInOtherCategories > 0 ? (
                    <Link href={hrefFor(null)} className="btn-pill">
                      Вижте резултатите във всички категории
                    </Link>
                  ) : null}
                  {!showArchived &&
                  (hasQuery ? archivedMatchesInScope : archivedCountInScope) >
                    0 ? (
                    <Button type="button" onClick={() => setShowArchived(true)}>
                      Покажете архивни (
                      {hasQuery ? archivedMatchesInScope : archivedCountInScope}
                      )
                    </Button>
                  ) : null}
                  {hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                    >
                      Изчистете филтрите
                    </Button>
                  ) : activeCategory !== null ? (
                    <Link href="/dokumenti" className="btn-pill-outline">
                      Вижте всички документи
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section {...pendingProps} aria-labelledby="documents-list-heading">
            <h2 id="documents-list-heading" className="sr-only">
              Списък с документи
            </h2>
            <ul className="card-dvor divide-y divide-border overflow-hidden">
              {filteredDocuments.map((doc) => (
                <DocumentRow
                  key={doc.slug}
                  doc={doc}
                  categoryHref={
                    activeCategory === null ? hrefFor(doc.category) : null
                  }
                />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  categoryHref,
}: {
  doc: DocumentRecord;
  /** Link to the Document's category (shown on „Всички документи“ only). */
  categoryHref: string | null;
}) {
  // Information-only entry (e.g. the current Обществен съвет): text, no button.
  const isInfoOnly = !doc.file && !doc.externalUrl;
  const fileMeta = getDocumentFileMeta(doc.file);
  const FileIcon = isInfoOnly ? InfoIcon : fileMeta.Icon;

  return (
    <li className="flex flex-col gap-x-6 gap-y-5 px-5 py-6 transition-colors hover:bg-brand-soft/45 sm:px-7 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 grid size-10 shrink-0 place-items-center rounded-full",
            isInfoOnly ? "bg-mint-strong text-brand" : fileMeta.discClass
          )}
        >
          <FileIcon className="size-5" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="type-h3 font-bold text-foreground">{doc.title}</h3>

          {/* Meta line with warm archived status pill */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 type-meta text-muted-foreground">
            <p className="min-w-0">
              <time dateTime={doc.publishedDate} className="tabular-nums">
                Публикуван {formatBgDateNumeric(doc.publishedDate)}
              </time>
              {categoryHref ? (
                <>
                  ,{" "}
                  <Link
                    href={categoryHref}
                    className="rounded-md underline decoration-1 underline-offset-4 transition-colors hover:text-brand"
                  >
                    {DOCUMENT_CATEGORY_LABELS[doc.category]}
                  </Link>
                </>
              ) : null}
              {doc.schoolYear ? (
                <span className="tabular-nums">, {doc.schoolYear} г.</span>
              ) : null}
            </p>
            {doc.archived ? (
              <span className="inline-flex items-center rounded-pill bg-tint-honey px-2.5 py-0.5 type-fine font-semibold text-ink-honey">
                архивен
              </span>
            ) : null}
          </div>

          {doc.description ? (
            <p className="mt-3 max-w-[65ch] text-foreground">
              {doc.description}
            </p>
          ) : null}
        </div>
      </div>

      {/* One outline action; a second target is a text link */}
      {isInfoOnly ? null : (
        <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 sm:pl-14 md:flex-col md:items-end md:pl-0">
          {doc.file ? (
            <a
              href={doc.file}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill-outline whitespace-nowrap"
            >
              <FileIcon className="size-5 shrink-0" aria-hidden="true" />
              {fileMeta.label}
              <span className="sr-only">
                {" "}
                — {doc.title} (отваря се в нов прозорец)
              </span>
            </a>
          ) : null}

          {doc.externalUrl ? (
            <a
              href={doc.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                doc.file
                  ? "link-text inline-flex items-center gap-2 whitespace-nowrap"
                  : "btn-pill-outline whitespace-nowrap"
              }
            >
              Към външен регистър
              <ArrowSquareOutIcon
                className="size-5 shrink-0"
                aria-hidden="true"
              />
              <span className="sr-only">
                {" "}
                — {doc.title} (отваря се в нов прозорец)
              </span>
            </a>
          ) : null}
        </div>
      )}
    </li>
  );
}
