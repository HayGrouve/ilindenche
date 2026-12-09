"use client";

import * as React from "react";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  BabyIcon,
  BowlFoodIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  FilePdfIcon,
  InfoIcon,
  PrinterIcon,
  RowsIcon,
  SparkleIcon,
  TableIcon,
} from "@phosphor-icons/react";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import type {
  AgeUnit,
  AllergenKey,
  SiteSettings,
  WeeklyMenu,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="card-dvor p-6 shadow-xs sm:p-8">
          <Badge variant="secondary" className="mb-3 rounded-full px-3 py-1">
            {siteSettings.shortName} · Хранене
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Седмично меню
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            В момента няма публикувано седмично меню. При въпроси относно
            храненето на децата можете да се свържете с администрацията на{" "}
            <a
              href={`tel:${siteSettings.building1.phone.replace(/\s+/g, "")}`}
              className="font-semibold text-[var(--brand)] underline underline-offset-4"
            >
              {siteSettings.building1.phone}
            </a>{" "}
            или на{" "}
            <a
              href={`mailto:${siteSettings.email}`}
              className="font-semibold text-[var(--brand)] underline underline-offset-4"
            >
              {siteSettings.email}
            </a>
            .
          </p>
        </header>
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
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 print:hidden">
        {/* Archive viewing banner */}
        {isViewingArchive ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[#B87503] bg-[#FEF6E2] px-4 py-3 text-sm text-foreground"
          >
            <div className="flex items-center gap-2">
              <ArchiveIcon
                weight="bold"
                className="size-4 shrink-0 text-[#9A5D00]"
                aria-hidden="true"
              />
              <span>
                Разглеждате архивно седмично меню за{" "}
                <strong className="font-bold">{weekLabel}</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectArchiveWeek(null)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#145033]"
            >
              <ArrowLeftIcon
                weight="bold"
                className="size-3.5"
                aria-hidden="true"
              />
              Към актуалната седмица
            </button>
          </div>
        ) : null}

        {/* Page Hero & Primary Controls */}
        <header className="card-dvor flex flex-col gap-5 p-5 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                >
                  <CalendarBlankIcon
                    weight="bold"
                    className="size-3.5 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  Седмица {weekLabel}
                </Badge>
                {!isViewingArchive ? (
                  <Badge className="rounded-full bg-[var(--brand-accent)] px-3 py-1 text-xs font-bold text-foreground">
                    Актуално меню
                  </Badge>
                ) : null}
              </div>

              <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
                Седмично меню
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Изберете звеното на Вашето дете, за да видите седмичното меню по
                дни, да отбележите алергени или да отпечатате лист за
                информационното табло.
              </p>
            </div>

            {/* Print + Secondary PDF actions */}
            {!pdfOnly ? (
              <div className="flex flex-col items-start gap-2.5 lg:items-end">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-pill min-h-11 text-sm"
                >
                  <PrinterIcon
                    weight="bold"
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  Версия за печат (табло)
                </button>
                <SecondaryPdfLinks links={pdfLinks} activeUnit={unit} />
              </div>
            ) : null}
          </div>

          {/* Segmented Звено Switcher + Desktop View Mode Toggle */}
          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Изберете звено"
              className="flex w-full items-stretch gap-1 rounded-full border border-border bg-[var(--brand-soft)] p-1 sm:inline-flex sm:w-auto sm:gap-1.5"
            >
              {AGE_UNIT_OPTIONS.map((option, idx) => {
                const isSelected = unit === option.value;
                const Icon =
                  option.value === "nursery" ? BabyIcon : BowlFoodIcon;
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
                    className={cn(
                      "inline-flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-all sm:flex-none sm:gap-2 sm:px-5 sm:py-2 sm:text-sm",
                      isSelected
                        ? "bg-[var(--brand)] font-bold text-white shadow-xs"
                        : "bg-transparent font-semibold text-foreground hover:bg-secondary/80"
                    )}
                  >
                    <Icon
                      weight="bold"
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="flex flex-col items-start leading-tight sm:flex-row sm:items-baseline sm:gap-1">
                      <span className="whitespace-nowrap">{option.label}</span>
                      <span
                        className={cn(
                          "text-[11px] font-normal whitespace-nowrap sm:text-sm",
                          isSelected ? "text-white/90" : "text-muted-foreground"
                        )}
                      >
                        ({option.ageRange})
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {!pdfOnly ? (
              <div
                role="group"
                aria-label="Начин на преглед"
                className="hidden items-center gap-1 rounded-full border border-border bg-[var(--brand-soft)] p-1 lg:inline-flex"
              >
                <button
                  type="button"
                  aria-pressed={desktopViewMode === "auto"}
                  onClick={() => setDesktopViewMode("auto")}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    desktopViewMode === "auto"
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <TableIcon
                    weight="bold"
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Цялата седмица
                </button>
                <button
                  type="button"
                  aria-pressed={desktopViewMode === "day"}
                  onClick={() => setDesktopViewMode("day")}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    desktopViewMode === "day"
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <RowsIcon
                    weight="bold"
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  По дни
                </button>
              </div>
            ) : null}
          </div>

          {/* Helpful note when Ясла is active */}
          {!pdfOnly && unit === "nursery" ? (
            <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-dashed border-[#A66300] bg-[#FFFBF2] px-4 py-3 text-sm text-foreground">
              <SparkleIcon
                weight="fill"
                className="mt-0.5 size-4 shrink-0 text-[#9A5D00]"
                aria-hidden="true"
              />
              <p className="leading-snug">
                {nurseryDiffCount > 0 || breadDiffersInNursery ? (
                  <>
                    Менюто за звено <strong>Ясла (1–3 г.)</strong> съвпада с
                    това за Детска градина, с изключение на маркираните с{" "}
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
            </div>
          ) : null}
        </header>

        {/* Active Звено Tab Panel */}
        <div
          id="weekly-menu-tabpanel"
          role="tabpanel"
          aria-labelledby={`unit-tab-${unit}`}
          className="flex flex-col gap-6"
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

              {/* Mobile-First „Днес“ Day-Card View (also shown on desktop when „По дни“ is selected) */}
              <div
                className={cn(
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

              {/* Desktop Full-Week Table (shown by default on lg+) */}
              {desktopViewMode === "auto" ? (
                <div className="hidden lg:block">
                  <DesktopWeekTable
                    resolvedMenu={resolvedMenu}
                    todayIndex={todayIndex}
                    selectedAllergens={selectedAllergens}
                    breadDiffersInNursery={breadDiffersInNursery}
                  />
                </div>
              ) : null}

              {/* Allergen & nutrition disclaimer note */}
              <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-border bg-white/80 px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                <InfoIcon
                  weight="bold"
                  className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <p>
                  Възможни са промени в седмичното меню при доставка на сезонни
                  продукти. При хранителни алергии или специален режим на Вашето
                  дете, моля уведомете медицинската сестра в съответната сграда.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Collapsible Previous Weeks Archive */}
        {archivedMenus.length > 0 ? (
          <section aria-labelledby="menu-archive-heading" className="pt-2">
            <details className="group card-dvor overflow-hidden shadow-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[var(--brand-soft)]/60 sm:px-6 [&::-webkit-details-marker]:hidden">
                <div className="flex items-center gap-3">
                  <span className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
                    <ArchiveIcon
                      weight="bold"
                      className="size-4"
                      aria-hidden="true"
                    />
                  </span>
                  <div>
                    <h2
                      id="menu-archive-heading"
                      className="text-base font-bold text-foreground"
                    >
                      Архив на предходни седмици ({archivedMenus.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Разгънете, за да прегледате или изтеглите менюта от
                      минали седмици.
                    </p>
                  </div>
                </div>
                <CaretDownIcon
                  weight="bold"
                  className="size-5 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>

              <ul className="divide-y divide-border border-t border-border bg-white">
                {archivedMenus.map((archiveItem) => {
                  const archiveLabel = formatWeekArchiveLabel(archiveItem);
                  const archivePdfs = getPdfLinksForMenu(archiveItem);
                  const archivePdfOnly = isPdfOnlyMenu(archiveItem);
                  const isCurrentlyOpened =
                    selectedArchiveSlug === archiveItem.slug;

                  return (
                    <li
                      key={archiveItem.slug}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground tabular-nums sm:text-base">
                            Седмица {archiveLabel}
                          </span>
                          {archivePdfOnly ? (
                            <Badge
                              variant="secondary"
                              className="rounded-full text-[11px]"
                            >
                              Само PDF
                            </Badge>
                          ) : null}
                          {isCurrentlyOpened ? (
                            <Badge className="rounded-full bg-[var(--brand)] text-[11px] text-white">
                              Преглеждате в момента
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {archivePdfOnly
                            ? "Публикувано като PDF документ от кухнята."
                            : "Пълно структурирано меню за Детска градина и Ясла."}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectArchiveWeek(archiveItem.slug);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--brand)] bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--brand)] transition-colors hover:bg-[var(--brand)] hover:text-white"
                        >
                          Отворете менюто
                        </button>

                        {archivePdfs.map((pdf) => (
                          <a
                            key={pdf.unit}
                            href={pdf.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-[var(--brand)] hover:bg-secondary"
                          >
                            <FilePdfIcon
                              weight="bold"
                              className="size-3.5 text-[var(--brand)]"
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

      {/* 1-Page Landscape Printable Noticeboard Sheet */}
      <PrintNoticeboardSheet
        resolvedMenu={resolvedMenu}
        siteSettings={siteSettings}
      />
    </>
  );
}
