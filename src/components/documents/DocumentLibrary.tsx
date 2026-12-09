"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArchiveBoxIcon,
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  FileDocIcon,
  FilePdfIcon,
  FilePptIcon,
  FileTextIcon,
  FilesIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  ScalesIcon,
  UsersThreeIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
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
        className="card-dvor flex flex-col gap-4 border-[var(--brand)]/30 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 inline-grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
            <ScalesIcon weight="bold" className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold text-foreground">
              Централизирана автоматизирана информационна система (ЦАИС ЕОП)
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Съгласно чл. 36а от Закона за обществените поръчки (ЗОП), всички
              актуални процедури, обявления и договори на ДГ № 52 „Илинденче“
              (ЕИК{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {siteInfo.eik}
              </span>
              ) се публикуват в електронната платформа ЦАИС ЕОП.
            </p>
          </div>
        </div>
        <a
          href={siteInfo.caisEopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill shrink-0 self-start sm:self-center"
        >
          Отворете ЦАИС ЕОП
          <ArrowSquareOutIcon
            weight="bold"
            className="size-4"
            aria-hidden="true"
          />
          <span className="sr-only"> (отваря се в нов прозорец)</span>
        </a>
      </section>
    );
  }

  if (category === "obshtestven-savet") {
    return (
      <section
        aria-label="Законова информация за Обществения съвет"
        className="card-dvor flex items-start gap-3.5 border-[var(--brand)]/30 bg-white p-5 sm:p-6"
      >
        <span className="mt-0.5 inline-grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
          <UsersThreeIcon weight="bold" className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold text-foreground">
            Обществен съвет към ДГ № 52 „Илинденче“
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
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
        className="card-dvor flex flex-col gap-3 border-[var(--brand)]/30 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 inline-grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
            <InfoIcon weight="bold" className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold text-foreground">
              Достъп до обществена информация (ЗДОИ)
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Заявления по ЗДОИ се приемат в деловодството на Сграда 1 (
              {siteInfo.building1Address}), на електронна поща{" "}
              <a
                href={`mailto:${siteInfo.email}`}
                className="font-semibold text-[var(--brand)] underline underline-offset-4"
              >
                {siteInfo.email}
              </a>{" "}
              или електронно чрез платформата{" "}
              <a
                href="https://pitay.government.bg/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--brand)] underline underline-offset-4"
              >
                pitay.government.bg
                <span className="sr-only"> (отваря се в нов прозорец)</span>
              </a>
              .
            </p>
          </div>
        </div>
        <Link
          href="/dostap-do-informatsiya"
          className="btn-pill-outline shrink-0 self-start sm:self-center"
        >
          Ред за подаване
        </Link>
      </section>
    );
  }

  return null;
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
    <div className="flex flex-col gap-6">
      {/* Mobile & tablet horizontal scrollable category pills */}
      <nav
        aria-label="Категории документи"
        className="lg:hidden"
      >
        <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
          Категории документи
        </p>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          <Link
            href="/dokumenti"
            aria-current={activeCategory === null ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              activeCategory === null
                ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                : "border-border bg-white text-foreground hover:border-[var(--brand)] hover:bg-secondary/60"
            )}
          >
            <span>Всички документи</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs tabular-nums",
                activeCategory === null
                  ? "bg-white/20 text-white"
                  : "bg-secondary text-foreground"
              )}
            >
              {allCount}
            </span>
          </Link>

          {DOCUMENT_CATEGORIES.map((category) => {
            const isCurrent = activeCategory === category;
            return (
              <Link
                key={category}
                href={`/dokumenti/${category}`}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
                  isCurrent
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-border bg-white text-foreground hover:border-[var(--brand)] hover:bg-secondary/60"
                )}
              >
                <span>{DOCUMENT_CATEGORY_LABELS[category]}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs tabular-nums",
                    isCurrent
                      ? "bg-white/20 text-white"
                      : "bg-secondary text-foreground"
                  )}
                >
                  {counts[category]}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop „Табло“ sidebar-and-rows grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
        {/* Desktop left sidebar */}
        <aside
          aria-label="Категории документи"
          className="hidden lg:sticky lg:top-24 lg:block"
        >
          <div className="card-dvor overflow-hidden shadow-xs">
            <div className="border-b border-border bg-[var(--brand-soft)]/70 px-4 py-3">
              <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Категории документи
              </h2>
            </div>

            <ul className="divide-y divide-border">
              <li>
                <Link
                  href="/dokumenti"
                  aria-current={activeCategory === null ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors",
                    activeCategory === null
                      ? "bg-[var(--brand)] font-semibold text-white"
                      : "font-medium text-foreground hover:bg-[var(--brand-soft)]"
                  )}
                >
                  <span className="leading-snug">Всички документи</span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                      activeCategory === null
                        ? "bg-white/20 text-white"
                        : "bg-secondary text-foreground"
                    )}
                  >
                    {allCount}
                  </span>
                </Link>
              </li>

              {DOCUMENT_CATEGORIES.map((category) => {
                const isCurrent = activeCategory === category;
                return (
                  <li key={category}>
                    <Link
                      href={`/dokumenti/${category}`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors",
                        isCurrent
                          ? "bg-[var(--brand)] font-semibold text-white"
                          : "font-medium text-foreground hover:bg-[var(--brand-soft)]"
                      )}
                    >
                      <span className="leading-snug">
                        {DOCUMENT_CATEGORY_LABELS[category]}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                          isCurrent
                            ? "bg-white/20 text-white"
                            : "bg-secondary text-foreground"
                        )}
                      >
                        {counts[category]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Main document list & controls column */}
        <div className="flex min-w-0 flex-col gap-4">
          <StatutoryNoteBanner category={activeCategory} siteInfo={siteInfo} />

          {/* Search & archive toolbar */}
          <div className="card-dvor flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="flex-1">
                <label
                  htmlFor="document-search-input"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Търсене в документите
                </label>
                <div className="relative flex items-center">
                  <MagnifyingGlassIcon
                    weight="bold"
                    className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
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
                    className="h-11 rounded-full border-input bg-white pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                  />
                  {query.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Изчистете търсенето"
                      className="absolute right-2 inline-grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <XIcon weight="bold" className="size-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* „Покажете архивни“ toggle */}
              <div className="flex shrink-0 items-center justify-between gap-3 rounded-full border border-border bg-[var(--brand-soft)]/70 px-4 py-2 md:h-11">
                <span
                  id="show-archived-label"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground"
                >
                  <ArchiveBoxIcon
                    weight="bold"
                    className="size-4 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  Покажете архивни
                  {archivedCountInScope > 0 ? (
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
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
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors",
                    showArchived ? "bg-[var(--brand)]" : "bg-[#B9CFC0]"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none block size-5 rounded-full bg-white shadow-xs transition-transform",
                      showArchived ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Live results summary bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-sm">
              <p
                aria-live="polite"
                className="font-medium text-muted-foreground tabular-nums"
              >
                {filteredDocuments.length === 0
                  ? "Няма намерени документи"
                  : `Показани: ${formatDocumentCountBg(filteredDocuments.length)}`}
                {normalizedQuery ? (
                  <>
                    {" "}
                    за „
                    <span className="font-semibold text-foreground">
                      {query.trim()}
                    </span>
                    “
                  </>
                ) : null}
                {!showArchived && archivedCountInScope > 0 ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · скрити архивни: {archivedCountInScope}
                  </span>
                ) : null}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] underline-offset-4 hover:underline"
                >
                  <ArrowCounterClockwiseIcon
                    weight="bold"
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Изчистете филтрите
                </button>
              ) : null}
            </div>
          </div>

          {/* Scannable document rows OR empty state */}
          {filteredDocuments.length === 0 ? (
            <section
              aria-label="Няма намерени документи"
              className="card-dvor flex flex-col items-center gap-4 px-6 py-12 text-center"
            >
              <span className="inline-grid size-12 place-items-center rounded-full bg-secondary text-[var(--brand)]">
                <FilesIcon
                  weight="duotone"
                  className="size-6"
                  aria-hidden="true"
                />
              </span>
              <div className="flex max-w-md flex-col gap-1">
                <h2 className="text-lg font-bold text-foreground">
                  Не открихме документи по зададените критерии
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {normalizedQuery
                    ? "Опитайте с друга ключова дума или изчистете филтрите, за да видите всички налични документи."
                    : archivedCountInScope > 0 && !showArchived
                      ? "В тази категория документи има само архивни записи. Включете „Покажете архивни“, за да ги разгледате."
                      : "В тази категория документи все още няма публикувани записи."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {!showArchived && archivedCountInScope > 0 ? (
                  <Button
                    type="button"
                    onClick={() => setShowArchived(true)}
                    className="h-10 rounded-full px-5 font-semibold"
                  >
                    Покажете архивни ({archivedCountInScope})
                  </Button>
                ) : null}
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetFilters}
                    className="h-10 rounded-full border-[var(--brand)] px-5 font-semibold text-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
                  >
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
            <section
              aria-labelledby="documents-list-heading"
              className="card-dvor overflow-hidden shadow-xs"
            >
              <h2 id="documents-list-heading" className="sr-only">
                Списък с документи
              </h2>
              <ul className="divide-y divide-border">
                {filteredDocuments.map((doc) => {
                  const fileAction = doc.file
                    ? getDocumentFileAction(doc.file)
                    : null;
                  const FileIcon = fileAction?.Icon;

                  return (
                    <li
                      key={doc.slug}
                      className={cn(
                        "flex flex-col gap-4 p-5 transition-colors hover:bg-[var(--brand-soft)]/50 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-6",
                        doc.archived && "bg-[var(--brand-soft)]/35"
                      )}
                    >
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      {/* Title */}
                      <h3 className="text-base leading-snug font-bold text-foreground">
                        {doc.title}
                      </h3>

                      {/* Metadata row: date, category (when viewing All), schoolYear, archived badge */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <time
                          dateTime={doc.publishedDate}
                          className="font-semibold text-muted-foreground tabular-nums"
                        >
                          Публикуван: {formatBgDateNumeric(doc.publishedDate)}
                        </time>

                        {activeCategory === null ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="text-border"
                            >
                              ·
                            </span>
                            <Link
                              href={`/dokumenti/${doc.category}`}
                              className="font-semibold text-[var(--brand)] underline-offset-4 hover:underline"
                            >
                              {DOCUMENT_CATEGORY_LABELS[doc.category]}
                            </Link>
                          </>
                        ) : null}

                        {doc.schoolYear ? (
                          <Badge
                            variant="secondary"
                            className="h-auto rounded-full px-2.5 py-0.5 text-xs font-semibold text-foreground tabular-nums"
                          >
                            {doc.schoolYear} г.
                          </Badge>
                        ) : null}

                        {doc.archived ? (
                          <Badge
                            variant="outline"
                            className="h-auto rounded-full border-[#D6AF56] bg-[#FFF4D6] px-2.5 py-0.5 text-xs font-semibold text-foreground"
                          >
                            Архивен
                          </Badge>
                        ) : null}
                      </div>

                      {/* Description */}
                      {doc.description ? (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {doc.description}
                        </p>
                      ) : null}

                      {/* Accessibility summary note for wet-signed / scanned PDFs */}
                      {doc.accessibilitySummary ? (
                        <div className="mt-1 flex items-start gap-2 rounded-[var(--radius-sm)] border border-border bg-[var(--brand-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                          <InfoIcon
                            weight="bold"
                            className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                            aria-hidden="true"
                          />
                          <p>
                            <span className="font-bold">
                              Резюме за достъпност:
                            </span>{" "}
                            {doc.accessibilitySummary}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    {/* High-contrast action buttons */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      {doc.file && fileAction && FileIcon ? (
                        <a
                          href={doc.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-pill whitespace-nowrap text-sm"
                        >
                          <FileIcon
                            weight="bold"
                            className="size-4 shrink-0"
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
                              ? "btn-pill-outline whitespace-nowrap text-sm"
                              : "btn-pill whitespace-nowrap text-sm"
                          }
                        >
                          Към външен регистър
                          <ArrowSquareOutIcon
                            weight="bold"
                            className="size-4 shrink-0"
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
    </div>
  );
}
