"use client";

import * as React from "react";
import {
  CaretDownIcon,
  ClockCounterClockwiseIcon,
  FilePdfIcon,
  PrinterIcon,
} from "@phosphor-icons/react";
import {
  Callout,
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import type {
  AgeUnit,
  AllergenKey,
  SiteSettings,
  WeeklyMenu,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { AllergenFilter } from "./AllergenFilter";
import { DesktopWeekTable } from "./DesktopWeekTable";
import { PdfFallbackCards, SecondaryPdfLinks } from "./PdfFallbackCards";
import { PrintNoticeboardSheet } from "./PrintNoticeboardSheet";
import { TodayCards } from "./TodayCards";
import {
  AGE_UNIT_OPTIONS,
  countMatchingMealsInMenu,
  countNurseryDiffMeals,
  formatWeekArchiveLabel,
  getPdfLinksForMenu,
  getSofiaDateIso,
  getTodayIndexInMenu,
  hasBreadNoteDiff,
  isPdfOnlyMenu,
  parseLocalIsoDate,
  resolveInitialDayIndex,
} from "./menu-helpers";

export interface WeeklyMenuViewProps {
  activeMenu: WeeklyMenu | null;
  archivedMenus: WeeklyMenu[];
  siteSettings: SiteSettings;
  initialTodayIso: string;
}

type DesktopViewMode = "auto" | "day";

const BREADCRUMBS = [{ label: "Седмично меню" }] as const;

export function WeeklyMenuView({
  activeMenu,
  archivedMenus,
  siteSettings,
  initialTodayIso,
}: WeeklyMenuViewProps) {
  const [unit, setUnit] = React.useState<AgeUnit>("kindergarten");
  const [selectedAllergens, setSelectedAllergens] = React.useState<
    AllergenKey[]
  >([]);
  const [selectedArchiveSlug, setSelectedArchiveSlug] = React.useState<
    string | null
  >(null);
  const [desktopViewMode, setDesktopViewMode] =
    React.useState<DesktopViewMode>("auto");
  const [todayIso, setTodayIso] = React.useState<string>(initialTodayIso);
  const hasUserSelectedDayRef = React.useRef(false);

  // Sync to the live Europe/Sofia calendar date after hydration so statically
  // prerendered pages always highlight the real current day.
  React.useEffect(() => {
    const liveIso = getSofiaDateIso();
    if (liveIso !== initialTodayIso) {
      setTodayIso(liveIso);
    }
  }, [initialTodayIso]);

  const todayDate = React.useMemo(
    () => parseLocalIsoDate(todayIso),
    [todayIso]
  );

  const displayedMenu = React.useMemo(() => {
    if (selectedArchiveSlug) {
      const found = archivedMenus.find(
        (item) => item.slug === selectedArchiveSlug
      );
      if (found) return found;
    }
    return activeMenu;
  }, [activeMenu, archivedMenus, selectedArchiveSlug]);

  const isViewingArchive = Boolean(
    selectedArchiveSlug &&
      activeMenu &&
      displayedMenu?.slug !== activeMenu.slug
  );

  const [selectedDayIndex, setSelectedDayIndex] = React.useState<number>(() =>
    displayedMenu ? resolveInitialDayIndex(displayedMenu.days, todayDate) : 0
  );

  // Reset selected weekday whenever switching weeks or syncing to live today
  React.useEffect(() => {
    if (!displayedMenu || hasUserSelectedDayRef.current) return;
    setSelectedDayIndex(resolveInitialDayIndex(displayedMenu.days, todayDate));
  }, [displayedMenu, todayDate]);

  const handleSelectDay = React.useCallback((index: number) => {
    hasUserSelectedDayRef.current = true;
    setSelectedDayIndex(index);
  }, []);

  const handleSelectArchiveWeek = React.useCallback((slug: string | null) => {
    hasUserSelectedDayRef.current = false;
    setSelectedArchiveSlug(slug);
  }, []);

  const tabRefs = React.useRef<Record<AgeUnit, HTMLButtonElement | null>>({
    kindergarten: null,
    nursery: null,
  });

  const handleUnitKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % AGE_UNIT_OPTIONS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + AGE_UNIT_OPTIONS.length) % AGE_UNIT_OPTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = AGE_UNIT_OPTIONS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextUnit = AGE_UNIT_OPTIONS[nextIndex].value;
      setUnit(nextUnit);
      tabRefs.current[nextUnit]?.focus();
    }
  };

  const handleToggleAllergen = React.useCallback((allergen: AllergenKey) => {
    setSelectedAllergens((prev) =>
      prev.includes(allergen)
        ? prev.filter((item) => item !== allergen)
        : [...prev, allergen]
    );
  }, []);

  const handleClearAllergens = React.useCallback(() => {
    setSelectedAllergens([]);
  }, []);

  const handlePrint = React.useCallback(() => {
    window.print();
  }, []);

  // Graceful empty state when no menus exist at all
  if (!displayedMenu) {
    return (
      <div className="print:hidden">
        <InnerPageBand>
          <PageHeader
            breadcrumbs={BREADCRUMBS}
            title="Седмично меню"
            lead={
              <>
                В момента няма публикувано седмично меню. При въпроси относно
                храненето на децата можете да се свържете с администрацията на{" "}
                <a
                  href={`tel:${siteSettings.building1.phone.replace(/\s+/g, "")}`}
                  className="link-inline tabular-nums"
                >
                  {siteSettings.building1.phone}
                </a>{" "}
                или на{" "}
                <a href={`mailto:${siteSettings.email}`} className="link-inline">
                  {siteSettings.email}
                </a>
                .
              </>
            }
          />
        </InnerPageBand>
      </div>
    );
  }

  const resolvedMenu = resolveMenuForUnit(displayedMenu, unit);
  const pdfOnly = isPdfOnlyMenu(displayedMenu);
  const weekLabel = formatWeekArchiveLabel(displayedMenu);
  const pdfLinks = getPdfLinksForMenu(displayedMenu);
  const todayIndex = getTodayIndexInMenu(resolvedMenu, todayDate);
  const breadDiffersInNursery = hasBreadNoteDiff(displayedMenu);
  const allergenMatchCount = countMatchingMealsInMenu(
    resolvedMenu.days,
    selectedAllergens
  );
  const nurseryDiffCount =
    unit === "nursery" ? countNurseryDiffMeals(resolvedMenu.days) : 0;

  return (
    <>
      {/* Everything on screen; the noticeboard sheet below is the print view */}
      <div className="print:hidden">
        {/* Page header on the sunlit band: title, week, intro and actions */}
        <InnerPageBand>
          <PageHeader
            breadcrumbs={BREADCRUMBS}
            title="Седмично меню"
            dateline={<>Седмица {weekLabel}</>}
            lead="Изберете звеното на Вашето дете, за да видите седмичното меню по дни, да отбележите алергени или да отпечатате лист за информационното табло."
          >
            {/* Print + original PDF actions */}
            {!pdfOnly ? (
              <div className="mt-6 flex flex-wrap items-center gap-x-7">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-pill"
                >
                  <PrinterIcon
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  Версия за печат (табло)
                </button>
                <SecondaryPdfLinks links={pdfLinks} activeUnit={unit} />
              </div>
            ) : null}
          </PageHeader>
        </InnerPageBand>

        <div className={PAGE_CONTAINER}>
          {/* Archive viewing banner */}
          {isViewingArchive ? (
            <div
              role="status"
              className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-2xl border border-border/80 bg-band-warm px-5 py-4 text-foreground shadow-soft sm:px-7 sm:py-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey"
                >
                  <ClockCounterClockwiseIcon className="size-5" />
                </span>
                <p>
                  Разглеждате архивно седмично меню за{" "}
                  <strong className="font-bold tabular-nums">{weekLabel}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectArchiveWeek(null)}
                className="btn-pill"
              >
                Към актуалната седмица
              </button>
            </div>
          ) : null}

          {/* Звено switch + desktop view switch */}
          <div
            className={cn(
              isViewingArchive ? "mt-6 lg:mt-8" : PAGE_BODY_GAP,
              "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
            )}
          >
            <div
              role="tablist"
              aria-label="Изберете звено"
              className="grid w-full grid-cols-2 sm:w-[28rem]"
            >
              {AGE_UNIT_OPTIONS.map((option, idx) => {
                const isSelected = unit === option.value;
                return (
                  <button
                    key={option.value}
                    ref={(el) => {
                      tabRefs.current[option.value] = el;
                    }}
                    id={`unit-tab-${option.value}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls="weekly-menu-tabpanel"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setUnit(option.value)}
                    onKeyDown={(event) => handleUnitKeyDown(event, idx)}
                    className="segment"
                  >
                    <span className="whitespace-nowrap">{option.label}</span>{" "}
                    <span className="whitespace-nowrap">
                      ({option.ageRange})
                    </span>
                  </button>
                );
              })}
            </div>

            {!pdfOnly ? (
              <div
                role="group"
                aria-label="Начин на преглед"
                className="hidden w-[22rem] grid-cols-2 lg:grid"
              >
                <button
                  type="button"
                  aria-pressed={desktopViewMode === "auto"}
                  onClick={() => setDesktopViewMode("auto")}
                  className="segment"
                >
                  Цялата седмица
                </button>
                <button
                  type="button"
                  aria-pressed={desktopViewMode === "day"}
                  onClick={() => setDesktopViewMode("day")}
                  className="segment"
                >
                  По дни
                </button>
              </div>
            ) : null}
          </div>

          {/* Helpful note when Ясла is active */}
          {!pdfOnly && unit === "nursery" ? (
            <p className="mt-5 max-w-[75ch] text-foreground">
              {nurseryDiffCount > 0 || breadDiffersInNursery ? (
                <>
                  Менюто за звено <strong>Ясла (1–3 г.)</strong> съвпада с това
                  за Детска градина, с изключение на маркираните с{" "}
                  <strong>„Различно в Ясла“</strong> ястия
                  {breadDiffersInNursery ? " и вида хляб" : ""}.
                </>
              ) : (
                <>
                  За тази седмица менюто за звено <strong>Ясла (1–3 г.)</strong>{" "}
                  съвпада изцяло с менюто за звено Детска градина.
                </>
              )}
            </p>
          ) : null}

          {/* Active Звено Tab Panel */}
          <div
            id="weekly-menu-tabpanel"
            role="tabpanel"
            aria-labelledby={`unit-tab-${unit}`}
            className="mt-10 lg:mt-12"
          >
            {pdfOnly ? (
              <PdfFallbackCards
                menu={displayedMenu}
                activeUnit={unit}
                siteSettings={siteSettings}
              />
            ) : (
              <>
                <AllergenFilter
                  selectedAllergens={selectedAllergens}
                  onToggle={handleToggleAllergen}
                  onClear={handleClearAllergens}
                  matchCount={allergenMatchCount}
                />

                {/* Mobile-first day view (also shown on desktop when „По дни“ is selected) */}
                <div
                  className={cn(
                    "mt-8 lg:mt-10",
                    desktopViewMode === "auto" ? "lg:hidden" : "block"
                  )}
                >
                  <TodayCards
                    resolvedMenu={resolvedMenu}
                    selectedDayIndex={selectedDayIndex}
                    onSelectDay={handleSelectDay}
                    todayIndex={todayIndex}
                    selectedAllergens={selectedAllergens}
                    breadDiffersInNursery={breadDiffersInNursery}
                  />
                </div>

                {/* Desktop full-week table (shown by default on lg+) */}
                {desktopViewMode === "auto" ? (
                  <div className="mt-10 hidden lg:block">
                    <DesktopWeekTable
                      resolvedMenu={resolvedMenu}
                      todayIndex={todayIndex}
                      selectedAllergens={selectedAllergens}
                      breadDiffersInNursery={breadDiffersInNursery}
                    />
                  </div>
                ) : null}

                {/* Allergen & nutrition disclaimer note */}
                <Callout className="mt-8">
                  <p className="max-w-[75ch] text-foreground">
                    Възможни са промени в седмичното меню при доставка на
                    сезонни продукти. При хранителни алергии или специален режим
                    на Вашето дете, моля уведомете медицинската сестра в
                    съответната сграда.
                  </p>
                </Callout>
              </>
            )}
          </div>

          {/* Collapsible Previous Weeks Archive */}
          {archivedMenus.length > 0 ? (
            <section
              aria-labelledby="menu-archive-heading"
              className="mt-12 lg:mt-20"
            >
              <details className="group card-dvor px-5 sm:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-5 text-left sm:py-6 [&::-webkit-details-marker]:hidden">
                  <div>
                    <h2
                      id="menu-archive-heading"
                      className="type-h3 font-bold text-foreground"
                    >
                      Архив на предходни седмици ({archivedMenus.length})
                    </h2>
                    <p className="type-meta text-muted-foreground">
                      Разгънете, за да прегледате или изтеглите менюта от
                      минали седмици.
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-strong text-foreground transition-colors group-hover:bg-mint-strong-hover"
                  >
                    <CaretDownIcon className="size-5 transition-transform duration-200 group-open:rotate-180" />
                  </span>
                </summary>

                <ul className="divide-y divide-border border-t border-border pb-2">
                  {archivedMenus.map((archiveItem) => {
                    const archiveLabel = formatWeekArchiveLabel(archiveItem);
                    const archivePdfs = getPdfLinksForMenu(archiveItem);
                    const archivePdfOnly = isPdfOnlyMenu(archiveItem);
                    const isCurrentlyOpened =
                      selectedArchiveSlug === archiveItem.slug;

                    return (
                      <li
                        key={archiveItem.slug}
                        className="flex flex-col gap-x-8 gap-y-1 py-4 md:flex-row md:items-center md:justify-between"
                      >
                        <div>
                          <p className="font-semibold text-foreground tabular-nums">
                            Седмица {archiveLabel}
                            {isCurrentlyOpened ? (
                              <span className="font-semibold text-brand">
                                {" "}
                                · Преглеждате в момента
                              </span>
                            ) : null}
                          </p>
                          <p className="type-meta text-muted-foreground">
                            {archivePdfOnly
                              ? "Публикувано като PDF документ от кухнята."
                              : "Пълно структурирано меню за Детска градина и Ясла."}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-6">
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectArchiveWeek(archiveItem.slug);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="link-text"
                          >
                            Отворете менюто
                          </button>

                          {archivePdfs.map((pdf) => (
                            <a
                              key={pdf.unit}
                              href={pdf.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-text inline-flex items-center gap-1.5"
                            >
                              <FilePdfIcon
                                className="size-5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>PDF · {pdf.label}</span>
                            </a>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </section>
          ) : null}
        </div>
      </div>

      {/* 1-Page Landscape Printable Noticeboard Sheet */}
      <PrintNoticeboardSheet
        resolvedMenu={resolvedMenu}
        siteSettings={siteSettings}
      />
    </>
  );
}
