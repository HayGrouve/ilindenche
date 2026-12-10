"use client";

import * as React from "react";
import Link from "next/link";
import {
  BowlFoodIcon,
  BreadIcon,
  FilePdfIcon,
  OrangeSliceIcon,
} from "@phosphor-icons/react";
import type { ResolvedWeeklyMenu } from "@/lib/menu-parser";
import type { AgeUnit, DayKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getSofiaTodayInfo } from "./format-bg";

export interface TodayMenuHomeCardProps {
  kindergartenMenu: ResolvedWeeklyMenu | null;
  nurseryMenu: ResolvedWeeklyMenu | null;
  initialTodayIso: string;
}

function getDayKeyFromIsoDate(isoDate: string): DayKey | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const utcDay = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  ).getUTCDay();
  const weekdayMap: Record<number, DayKey | undefined> = {
    1: "mon",
    2: "tue",
    3: "wed",
    4: "thu",
    5: "fri",
  };
  return weekdayMap[utcDay] ?? null;
}

function resolveDayKeyForIso(
  days: readonly { dayKey: DayKey }[],
  isoDate: string
): DayKey {
  if (days.length === 0) return "mon";
  const dayKey = getDayKeyFromIsoDate(isoDate);
  if (dayKey && days.some((d) => d.dayKey === dayKey)) {
    return dayKey;
  }
  return days[0].dayKey;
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
  kindergartenMenu,
  nurseryMenu,
  initialTodayIso,
}: TodayMenuHomeCardProps) {
  const [unit, setUnit] = React.useState<AgeUnit>("kindergarten");
  const [todayIso, setTodayIso] = React.useState<string>(initialTodayIso);
  const hasManualSelection = React.useRef(false);

  const activeMenu = unit === "nursery" ? nurseryMenu : kindergartenMenu;

  const [selectedDayKey, setSelectedDayKey] = React.useState<DayKey>(() =>
    resolveDayKeyForIso(
      kindergartenMenu?.days ?? nurseryMenu?.days ?? [],
      initialTodayIso
    )
  );

  // Sync live Europe/Sofia date after mount only when the user has not
  // manually selected a weekday; never depend on `unit` / `activeMenu` so
  // switching between Детска градина and Ясла preserves the chosen weekday.
  React.useEffect(() => {
    const liveInfo = getSofiaTodayInfo();
    if (liveInfo.isoDate !== initialTodayIso) {
      setTodayIso(liveInfo.isoDate);
      if (!hasManualSelection.current) {
        const defaultDays = kindergartenMenu?.days ?? nurseryMenu?.days ?? [];
        setSelectedDayKey(resolveDayKeyForIso(defaultDays, liveInfo.isoDate));
      }
    }
  }, [initialTodayIso, kindergartenMenu, nurseryMenu]);

  const handleSelectDay = React.useCallback((dayKey: DayKey) => {
    hasManualSelection.current = true;
    setSelectedDayKey(dayKey);
  }, []);

  const todayDayKey = React.useMemo(
    () => getDayKeyFromIsoDate(todayIso),
    [todayIso]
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
          <Link href="/sedmichno-menyu" className="btn-pill mt-auto w-full">
            Към седмичното меню
          </Link>
        </div>
      </section>
    );
  }

  const isCurrentWeek =
    todayIso >= activeMenu.weekStart && todayIso <= activeMenu.weekEnd;

  const selectedDay =
    activeMenu.days.find((d) => d.dayKey === selectedDayKey) ??
    activeMenu.days[0];

  const isSelectedToday =
    isCurrentWeek && Boolean(selectedDay) && todayDayKey === selectedDay?.dayKey;

  const units: readonly { id: AgeUnit; label: string }[] = [
    { id: "kindergarten", label: "Детска градина" },
    { id: "nursery", label: "Ясла (1-3 г.)" },
  ];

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
          Днес в чинията
        </h3>
        <p className="font-semibold tabular-nums">
          Седмица {activeMenu.weekLabel}
        </p>
      </div>

      <div className={BODY}>
        {/* Unit switcher: Детска градина / Ясла */}
        <div
          role="group"
          aria-label="Избор на звено"
          className="grid grid-cols-2"
        >
          {units.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setUnit(option.id)}
              aria-pressed={unit === option.id}
              className="segment"
            >
              {option.label}
            </button>
          ))}
        </div>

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
              const isToday = isCurrentWeek && todayDayKey === day.dayKey;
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

            {/* Re-keyed per unit + day so the three meals re-plate. */}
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
          </div>
        ) : (
          <div className="mt-7 mb-6 border-t border-border pt-5">
            <p className="text-foreground">
              Менюто за тази седмица е публикувано в PDF формат.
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

        <Link href="/sedmichno-menyu" className="btn-pill mt-auto w-full">
          Седмично меню и алергени
        </Link>
      </div>
    </section>
  );
}
