"use client";

import * as React from "react";
import Link from "next/link";
import {
  BowlFoodIcon,
  BreadIcon,
  FilePdfIcon,
  OrangeSliceIcon,
} from "@phosphor-icons/react";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import type { DayKey, WeeklyMenu } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ClosedDayNote } from "@/components/menu/TodayCards";
import {
  AGE_UNIT_OPTIONS,
  formatWeekArchiveLabel,
  getTodayDayKey,
  isDateWithinMenuWeek,
  menuHref,
  parseLocalIsoDate,
  selectMenuWeek,
} from "@/components/menu/menu-helpers";
import { useMenuUnit } from "@/components/menu/use-menu-state";
import { useSofiaToday } from "@/components/shared/use-sofia-today";

export interface TodayMenuHomeCardProps {
  /** Recent and upcoming menus; the week is picked in the browser. */
  menus: WeeklyMenu[];
  /** Build-time Sofia date: the deterministic server fallback. */
  initialTodayIso: string;
}

const SURFACE = "card-dvor flex h-full flex-col overflow-hidden";
/** Solid green title block: the widget is the lively cell of the homepage. */
const HEADER = "bg-brand px-5 py-5 text-white sm:px-7 sm:py-6";
const BODY = "flex flex-1 flex-col p-5 sm:p-7";
/** One meal: icon disc + term in the first column, dishes in the second.
    `.meal-row` re-plates the row when the day or the unit changes. */
const MEAL_ROW =
  "meal-row py-3.5 sm:grid sm:grid-cols-[13rem_1fr] sm:items-start sm:gap-x-5";
const MEAL_TERM =
  "mb-1.5 flex items-center gap-2.5 type-meta font-semibold text-brand sm:mb-0";
const MEAL_DISC = "grid size-9 shrink-0 place-items-center rounded-full";
const MEAL_VALUE = "text-foreground sm:pt-1.5";
const MEAL_UNIT_NOTE = "font-medium text-muted-foreground";

function mealIndex(index: number): React.CSSProperties {
  return { "--meal-i": index } as React.CSSProperties;
}

export function TodayMenuHomeCard({
  menus,
  initialTodayIso,
}: TodayMenuHomeCardProps) {
  const { unit, setUnit } = useMenuUnit({ syncUrl: false });
  const { todayIso, isLive } = useSofiaToday(initialTodayIso);

  // Pick the week by today's Sofia date (#32), in the browser.
  const selection = React.useMemo(
    () => selectMenuWeek(menus, todayIso),
    [menus, todayIso]
  );
  const weekMenu = selection.menu;
  const activeMenu = React.useMemo(
    () => (weekMenu ? resolveMenuForUnit(weekMenu, unit) : null),
    [weekMenu, unit]
  );

  // Today's weekday, only once the live date is known and only when it falls
  // inside the shown week: the build date never claims „днес“.
  const todayDayKey = React.useMemo<DayKey | null>(() => {
    if (!isLive || !weekMenu) return null;
    const today = parseLocalIsoDate(todayIso);
    const key = getTodayDayKey(today);
    return key &&
      isDateWithinMenuWeek(weekMenu, today) &&
      weekMenu.days.some((d) => d.dayKey === key)
      ? key
      : null;
  }, [isLive, weekMenu, todayIso]);

  // A day the parent picked sticks to its week; otherwise today or Monday.
  // Switching Детска градина / Ясла keeps the chosen weekday.
  const [manualDay, setManualDay] = React.useState<{
    slug: string;
    dayKey: DayKey;
  } | null>(null);
  const selectedDayKey: DayKey | null =
    manualDay && manualDay.slug === weekMenu?.slug
      ? manualDay.dayKey
      : todayDayKey;

  const handleSelectDay = React.useCallback(
    (dayKey: DayKey) => {
      if (weekMenu) setManualDay({ slug: weekMenu.slug, dayKey });
    },
    [weekMenu]
  );

  if (!activeMenu) {
    return (
      <section aria-labelledby="today-plate-heading" className={SURFACE}>
        <div className={HEADER}>
          <h3
            id="today-plate-heading"
            className="section-heading font-extrabold text-white"
          >
            Днес в чинията
          </h3>
        </div>
        <div className={BODY}>
          <p>
            Актуалното седмично меню се публикува всяка седмица за звената
            „Детска градина“ и „Ясла“.
          </p>
          <Link href={menuHref(unit)} className="btn-pill mt-auto w-full">
            Към седмичното меню
          </Link>
        </div>
      </section>
    );
  }

  const selectedDay =
    activeMenu.days.find((d) => d.dayKey === selectedDayKey) ??
    activeMenu.days[0];

  const isSelectedToday =
    Boolean(selectedDay) && todayDayKey === selectedDay?.dayKey;

  // „Днес“ wording only when today is a weekday inside the shown week.
  const heading = todayDayKey
    ? "Днес в чинията"
    : isLive && selection.status === "next"
      ? "В чинията следващата седмица"
      : "Седмично меню";
  const showNotPublished =
    isLive &&
    (selection.status === "stale" || selection.status === "upcoming-only");
  const weekLabel = weekMenu ? formatWeekArchiveLabel(weekMenu) : "";
  // This week is missing but a later week is already out: link straight to it.
  const laterMenu =
    selection.status === "stale" ? selection.laterMenu : null;

  const selectedDayIndex = Math.max(
    0,
    activeMenu.days.findIndex((d) => d.dayKey === selectedDay?.dayKey)
  );

  return (
    <section aria-labelledby="today-plate-heading" className={SURFACE}>
      <div
        className={cn(
          HEADER,
          "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"
        )}
      >
        <h3
          id="today-plate-heading"
          className="section-heading font-extrabold text-white"
        >
          {heading}
        </h3>
        <p className="font-semibold tabular-nums">
          Седмица {weekLabel}
        </p>
      </div>

      <div className={BODY}>
        {/* Unit switcher: Детска градина / Ясла */}
        <div
          role="group"
          aria-label="Избор на звено"
          className="grid grid-cols-2"
        >
          {/* Same labels as the Седмично меню page */}
          {AGE_UNIT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setUnit(option.value)}
              aria-pressed={unit === option.value}
              className="segment"
            >
              <span className="whitespace-nowrap">{option.label}</span>{" "}
              <span className="whitespace-nowrap">({option.ageRange})</span>
            </button>
          ))}
        </div>

        {showNotPublished ? (
          <div role="status" className="mt-4 text-foreground">
            <p>
              <strong className="font-semibold">
                Менюто за тази седмица все още не е публикувано.
              </strong>{" "}
              {selection.status === "stale"
                ? "Показваме последното публикувано меню – за седмица "
                : "Показваме менюто за седмица "}
              <span className="tabular-nums">{weekLabel}</span>.
            </p>
            {laterMenu ? (
              <p className="mt-1">
                <Link
                  href={menuHref(unit, { laterWeek: true })}
                  className="link-inline font-semibold"
                >
                  Вижте менюто за седмица{" "}
                  <span className="tabular-nums">
                    {formatWeekArchiveLabel(laterMenu)}
                  </span>
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Mon-Fri quick day selector: a green marker slides under the
            chosen day (`.day-marker`), the day cells themselves stay put. */}
        {activeMenu.hasStructuredMeals && activeMenu.days.length > 0 ? (
          <div
            role="group"
            aria-label="Избор на ден от седмицата"
            className="relative mt-3 grid grid-cols-5 gap-1.5"
          >
            <span
              aria-hidden="true"
              className="day-marker z-0"
              style={{ "--day-index": selectedDayIndex } as React.CSSProperties}
            />
            {activeMenu.days.map((day) => {
              const selected = selectedDay?.dayKey === day.dayKey;
              const isToday = todayDayKey === day.dayKey;
              return (
                <button
                  key={day.dayKey}
                  type="button"
                  onClick={() => handleSelectDay(day.dayKey)}
                  aria-pressed={selected}
                  className={cn(
                    "relative z-10 flex min-h-14 flex-col items-center justify-center rounded-md border px-1 leading-tight transition-[color,border-color,background-color,transform] duration-200 active:scale-[0.96]",
                    selected
                      ? "border-transparent font-bold text-white"
                      : isToday
                        ? "border-brand-accent bg-tint-honey/55 text-foreground hover:border-brand hover:bg-tint-honey/80"
                        : "border-input text-foreground hover:border-brand hover:text-brand"
                  )}
                >
                  <span className="type-body leading-tight font-semibold">
                    {day.shortLabel}
                  </span>
                  <span
                    className={cn(
                      "type-fine tabular-nums",
                      selected
                        ? "text-white"
                        : isToday
                          ? "font-semibold text-ink-honey"
                          : "text-muted-foreground"
                    )}
                  >
                    {isToday ? "днес" : day.date}
                  </span>
                  {day.closedNote ? (
                    <span className="sr-only">, неучебен ден</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Meal list or PDF fallback */}
        {activeMenu.hasStructuredMeals && selectedDay ? (
          <div className="mt-7 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="type-h3 font-bold text-foreground tabular-nums">
                {selectedDay.dayLabel}, {selectedDay.date}
              </p>
              {isSelectedToday ? (
                <span className="inline-flex items-center rounded-pill bg-tint-honey px-3 py-0.5 type-fine font-bold text-ink-honey">
                  Днес
                </span>
              ) : null}
            </div>
            {unit === "nursery" && selectedDay.hasNurseryDiff ? (
              <p className="type-meta text-muted-foreground">
                различно в Ясла
              </p>
            ) : null}

            {selectedDay.closedNote ? (
              <ClosedDayNote note={selectedDay.closedNote} className="mt-3" />
            ) : (
              // Re-keyed per unit + day so the three meals re-plate.
              <dl
                key={`${unit}-${selectedDay.dayKey}`}
                className="mt-3 divide-y divide-border border-t border-border leading-normal"
              >
                <div className={MEAL_ROW} style={mealIndex(0)}>
                  <dt className={MEAL_TERM}>
                    <span
                      aria-hidden="true"
                      className={cn(MEAL_DISC, "bg-tint-honey text-ink-honey")}
                    >
                      <BreadIcon weight="fill" className="size-5" />
                    </span>
                    <span>
                      Закуска
                      {selectedDay.breakfast.isNurseryDiff ? (
                        <span className={MEAL_UNIT_NOTE}> (Ясла)</span>
                      ) : null}
                    </span>
                  </dt>
                  <dd className={MEAL_VALUE}>{selectedDay.breakfast.text}</dd>
                  {selectedDay.breakfast.snack10 ? (
                    <dd className="mt-0.5 type-meta text-muted-foreground sm:col-start-2">
                      <span className="font-semibold text-foreground">10:00 ч.:</span>{" "}
                      {selectedDay.breakfast.snack10}
                    </dd>
                  ) : null}
                </div>

                <div className={MEAL_ROW} style={mealIndex(1)}>
                  <dt className={MEAL_TERM}>
                    <span
                      aria-hidden="true"
                      className={cn(MEAL_DISC, "bg-mint-strong text-brand")}
                    >
                      <BowlFoodIcon weight="fill" className="size-5" />
                    </span>
                    Обяд
                  </dt>
                  <dd className={cn(MEAL_VALUE, "space-y-0.5")}>
                    {selectedDay.lunchFirst.text ? (
                      <p>
                        <span className="font-semibold text-muted-foreground">I:</span>{" "}
                        {selectedDay.lunchFirst.text}
                      </p>
                    ) : null}
                    {selectedDay.lunchSecond.text ? (
                      <p>
                        <span className="font-semibold text-muted-foreground">II:</span>{" "}
                        {selectedDay.lunchSecond.text}
                      </p>
                    ) : null}
                    {selectedDay.lunchThird.text ? (
                      <p>
                        <span className="font-semibold text-muted-foreground">III:</span>{" "}
                        {selectedDay.lunchThird.text}
                      </p>
                    ) : null}
                  </dd>
                </div>

                <div className={MEAL_ROW} style={mealIndex(2)}>
                  <dt className={MEAL_TERM}>
                    <span
                      aria-hidden="true"
                      className={cn(MEAL_DISC, "bg-tint-apricot text-ink-apricot")}
                    >
                      <OrangeSliceIcon weight="fill" className="size-5" />
                    </span>
                    <span>
                      Следобедна закуска
                      {selectedDay.afternoonSnack.isNurseryDiff ? (
                        <span className={MEAL_UNIT_NOTE}> (Ясла)</span>
                      ) : null}
                    </span>
                  </dt>
                  <dd className={MEAL_VALUE}>
                    {selectedDay.afternoonSnack.text}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        ) : (
          <div className="mt-7 mb-6 border-t border-border pt-5">
            <p className="text-foreground">
              Менюто за седмица{" "}
              <span className="tabular-nums">{weekLabel}</span> е публикувано
              в PDF формат.
            </p>
            {activeMenu.pdfUrl ? (
              <a
                href={activeMenu.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill-outline mt-4"
              >
                <FilePdfIcon className="size-5" aria-hidden="true" />
                Изтеглете PDF меню
              </a>
            ) : null}
          </div>
        )}

        <Link href={menuHref(unit)} className="btn-pill mt-auto w-full">
          Седмично меню и алергени
        </Link>
      </div>
    </section>
  );
}
