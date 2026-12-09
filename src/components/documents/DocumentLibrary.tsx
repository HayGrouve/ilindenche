"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowSquareOutIcon,
  FileDocIcon,
  FilePdfIcon,
  FilePptIcon,
  FileTextIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
  type DocumentRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  formatBgDateNumeric,
  formatDocumentCountBg,
} from "@/components/editorial/format-bg-date";

export interface DocumentLibrarySiteInfo {
  eik: string;
  email: string;
  caisEopUrl: string;
  building1Address: string;
}

export interface DocumentLibraryProps {
  documents: readonly DocumentRecord[];
  activeCounts: Readonly<Record<DocumentCategory, number>>;
  totalCounts: Readonly<Record<DocumentCategory, number>>;
  activeCategory: DocumentCategory | null;
  siteInfo: DocumentLibrarySiteInfo;
}

function getDocumentFileAction(fileUrl: string): {
  label: string;
  Icon: typeof FilePdfIcon;
} {
  const cleanPath = fileUrl.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (cleanPath.endsWith(".pptx") || cleanPath.endsWith(".ppt")) {
    return { label: "Отворете презентация", Icon: FilePptIcon };
  }
  if (cleanPath.endsWith(".docx") || cleanPath.endsWith(".doc")) {
    return { label: "Отворете документ", Icon: FileDocIcon };
  }
  if (cleanPath.endsWith(".pdf")) {
    return { label: "Отворете PDF", Icon: FilePdfIcon };
  }
  return { label: "Отворете документ", Icon: FileTextIcon };
}

const NOTE_BLOCK =
  "flex flex-col gap-x-8 gap-y-4 rounded-md bg-[var(--mint-strong)] px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between";
const NOTE_HEADING = "type-lead font-bold text-foreground";
const NOTE_TEXT = "mt-1.5 max-w-[65ch] text-foreground";
/** Inline link inside a paragraph: `.link-text` without its block padding. */
const INLINE_LINK =
  "font-semibold text-[var(--brand)] underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-[var(--brand-deep)]";

function StatutoryNoteBanner({
  category,
  siteInfo,
}: {
  category: DocumentCategory | null;
  siteInfo: DocumentLibrarySiteInfo;
}) {
  if (category === "profil-na-kupuvacha") {
    return (
      <section
        aria-label="Законова информация за Профил на купувача"
        className={NOTE_BLOCK}
      >
        <div className="min-w-0">
          <h2 className={NOTE_HEADING}>
            Централизирана автоматизирана информационна система (ЦАИС ЕОП)
          </h2>
          <p className={NOTE_TEXT}>
            Съгласно чл. 36а от Закона за обществените поръчки (ЗОП), всички
            актуални процедури, обявления и договори на ДГ № 52 „Илинденче“
            (ЕИК{" "}
            <span className="font-semibold tabular-nums">{siteInfo.eik}</span>)
            се публикуват в електронната платформа ЦАИС ЕОП.
          </p>
        </div>
        <a
          href={siteInfo.caisEopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill shrink-0 self-start whitespace-nowrap md:self-center"
        >
          Отворете ЦАИС ЕОП
          <ArrowSquareOutIcon className="size-5 shrink-0" aria-hidden="true" />
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
      </section>
    );
  }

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

const CATEGORY_LINK =
  "flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-md px-3.5 py-2 leading-snug whitespace-nowrap transition-colors lg:whitespace-normal";
const CATEGORY_LINK_ON = "bg-[var(--brand)] font-bold text-white";
const CATEGORY_LINK_OFF =
  "font-medium text-foreground hover:bg-[var(--mint-strong)]";

function CategoryLink({
  href,
  label,
  count,
  current,
}: {
  href: string;
  label: string;
  count: number;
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
      <span>{label}</span>
      <span
        className={cn(
          "shrink-0 tabular-nums",
          current ? "text-white" : "text-muted-foreground"
        )}
      >
        {count}
      </span>
    </Link>
  );
}

export function DocumentLibrary({
  documents,
  activeCounts,
  totalCounts,
  activeCategory,
  siteInfo,
}: DocumentLibraryProps) {
  const [query, setQuery] = React.useState("");
  const [showArchived, setShowArchived] = React.useState(false);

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

  const archivedCountInScope = React.useMemo(
    () => categoryScopedDocuments.filter((doc) => doc.archived).length,
    [categoryScopedDocuments]
  );

  const normalizedQuery = query.trim().toLocaleLowerCase("bg");

  const filteredDocuments = React.useMemo(() => {
    return categoryScopedDocuments.filter((doc) => {
      if (!showArchived && doc.archived) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        doc.title,
        doc.description ?? "",
        doc.schoolYear ?? "",
        doc.accessibilitySummary ?? "",
        DOCUMENT_CATEGORY_LABELS[doc.category],
      ]
        .join(" ")
        .toLocaleLowerCase("bg");

      return haystack.includes(normalizedQuery);
    });
  }, [categoryScopedDocuments, showArchived, normalizedQuery]);

  const hasActiveFilters = normalizedQuery.length > 0 || showArchived;

  const resetFilters = () => {
    setQuery("");
    setShowArchived(false);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      {/* Categories: one nav. A scrollable row below lg, a plain list beside
          the documents from lg. Padding keeps focus rings inside the scroller. */}
      <nav
        aria-labelledby="document-categories-heading"
        className="min-w-0 lg:sticky lg:top-24"
      >
        <h2
          id="document-categories-heading"
          className="type-meta font-semibold text-muted-foreground lg:px-3.5"
        >
          Категории документи
        </h2>
        <ul className="-mx-5 mt-1 flex gap-1 overflow-x-auto px-5 py-2 lg:mx-0 lg:mt-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-0">
          <li className="shrink-0 lg:shrink">
            <CategoryLink
              href="/dokumenti"
              label="Всички документи"
              count={allCount}
              current={activeCategory === null}
            />
          </li>
          {DOCUMENT_CATEGORIES.map((category) => (
            <li key={category} className="shrink-0 lg:shrink">
              <CategoryLink
                href={`/dokumenti/${category}`}
                label={DOCUMENT_CATEGORY_LABELS[category]}
                count={counts[category]}
                current={activeCategory === category}
              />
            </li>
          ))}
        </ul>
      </nav>

      {/* Main column: statutory note, search tool, document rows */}
      <div className="flex min-w-0 flex-col gap-8">
        <StatutoryNoteBanner category={activeCategory} siteInfo={siteInfo} />

        {/* Search & archive tool: the one white surface on the page */}
        <div className="card-dvor p-5 sm:p-6">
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
                placeholder="напр. правилник, заявление, бюджет, протокол..."
                aria-label="Търсене в документите по ключова дума"
                autoComplete="off"
                className="pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Изчистете търсенето"
                  className="absolute right-0 inline-grid size-11 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                >
                  <XIcon className="size-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Live results summary */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <p aria-live="polite" className="text-foreground tabular-nums">
                {filteredDocuments.length === 0
                  ? "Няма намерени документи"
                  : `Показани: ${formatDocumentCountBg(filteredDocuments.length)}`}
                {normalizedQuery ? (
                  <>
                    {" "}
                    за „<span className="font-semibold">{query.trim()}</span>“
                  </>
                ) : null}
                {!showArchived && archivedCountInScope > 0 ? (
                  <span className="text-muted-foreground">
                    , скрити архивни: {archivedCountInScope}
                  </span>
                ) : null}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="link-text rounded-sm"
                >
                  Изчистете филтрите
                </button>
              ) : null}
            </div>

            {/* „Покажете архивни“ switch */}
            <div className="flex min-h-11 shrink-0 items-center justify-between gap-4">
              <span
                id="show-archived-label"
                className="font-semibold text-foreground"
              >
                Покажете архивни
                {archivedCountInScope > 0 ? (
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {" "}
                    ({archivedCountInScope})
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
                    ? "border-[var(--brand)] bg-[var(--brand)]"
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
            </div>
          </div>
        </div>

        {/* Document rows OR empty state */}
        {filteredDocuments.length === 0 ? (
          <section
            aria-label="Няма намерени документи"
            className="border-t-2 border-foreground pt-8"
          >
            <h2 className="type-h3 font-bold text-foreground">
              Не открихме документи по зададените критерии
            </h2>
            <p className="mt-3 max-w-[65ch] text-foreground">
              {normalizedQuery
                ? "Опитайте с друга ключова дума или изчистете филтрите, за да видите всички налични документи."
                : archivedCountInScope > 0 && !showArchived
                  ? "В тази категория документи има само архивни записи. Включете „Покажете архивни“, за да ги разгледате."
                  : "В тази категория документи все още няма публикувани записи."}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!showArchived && archivedCountInScope > 0 ? (
                <Button type="button" onClick={() => setShowArchived(true)}>
                  Покажете архивни ({archivedCountInScope})
                </Button>
              ) : null}
              {hasActiveFilters ? (
                <Button type="button" variant="outline" onClick={resetFilters}>
                  Изчистете филтрите
                </Button>
              ) : activeCategory !== null ? (
                <Link href="/dokumenti" className="btn-pill-outline">
                  Вижте всички документи
                </Link>
              ) : null}
            </div>
          </section>
        ) : (
          <section aria-labelledby="documents-list-heading">
            <h2 id="documents-list-heading" className="sr-only">
              Списък с документи
            </h2>
            <ul className="divide-y divide-border border-t-2 border-foreground">
              {filteredDocuments.map((doc) => {
                const fileAction = doc.file
                  ? getDocumentFileAction(doc.file)
                  : null;
                const FileIcon = fileAction?.Icon;

                return (
                  <li
                    key={doc.slug}
                    className="flex flex-col gap-x-8 gap-y-5 py-7 md:flex-row md:items-start md:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="type-h3 font-bold text-foreground">
                        {doc.title}
                      </h3>

                      {/* Meta line: plain comma-separated text */}
                      <p className="mt-1.5 type-meta text-muted-foreground">
                        <time
                          dateTime={doc.publishedDate}
                          className="tabular-nums"
                        >
                          Публикуван {formatBgDateNumeric(doc.publishedDate)}
                        </time>
                        {activeCategory === null ? (
                          <>
                            ,{" "}
                            <Link
                              href={`/dokumenti/${doc.category}`}
                              className="rounded-sm py-2 underline decoration-1 underline-offset-4 transition-colors hover:text-foreground"
                            >
                              {DOCUMENT_CATEGORY_LABELS[doc.category]}
                            </Link>
                          </>
                        ) : null}
                        {doc.schoolYear ? (
                          <span className="tabular-nums">
                            , {doc.schoolYear} г.
                          </span>
                        ) : null}
                        {doc.archived ? (
                          <>
                            ,{" "}
                            <span className="font-semibold text-foreground">
                              архивен
                            </span>
                          </>
                        ) : null}
                      </p>

                      {doc.description ? (
                        <p className="mt-3 max-w-[65ch] text-foreground">
                          {doc.description}
                        </p>
                      ) : null}

                      {/* Accessibility summary for wet-signed / scanned PDFs */}
                      {doc.accessibilitySummary ? (
                        <p className="mt-4 max-w-[65ch] rounded-md bg-[var(--mint-strong)] px-4 py-3 type-meta text-foreground">
                          <span className="font-bold">
                            Резюме за достъпност:
                          </span>{" "}
                          {doc.accessibilitySummary}
                        </p>
                      ) : null}
                    </div>

                    {/* One outline action; a second target is a text link */}
                    <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 md:flex-col md:items-end">
                      {doc.file && fileAction && FileIcon ? (
                        <a
                          href={doc.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-pill-outline whitespace-nowrap"
                        >
                          <FileIcon
                            className="size-5 shrink-0"
                            aria-hidden="true"
                          />
                          {fileAction.label}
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
                              ? "link-text inline-flex items-center gap-2 rounded-sm whitespace-nowrap"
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
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
