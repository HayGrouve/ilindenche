"use client";

import * as React from "react";
import Link from "next/link";
import { FilePdfIcon } from "@phosphor-icons/react";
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

const SURFACE = "card-dvor flex flex-col p-5 sm:p-7";
const MEAL_TERM = "type-meta font-semibold text-[var(--brand)]";
const MEAL_UNIT_NOTE = "font-medium text-muted-foreground";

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
        <h2 id="today-plate-heading" className="section-heading">
          Днес в чинията
        </h2>
        <p className="mt-3 text-muted-foreground">
          Актуалното седмично меню се публикува всяка седмица за звената
          „Детска градина“ и „Ясла“.
        </p>
        <Link href="/sedmichno-menyu" className="btn-pill mt-6 w-full">
          Към седмичното меню
        </Link>
      </section>
    );
  }

  const isCurrentWeek =
    todayIso >= activeMenu.weekStart && todayIso <= activeMenu.weekEnd;

  const selectedDay =
    activeMenu.days.find((d) => d.dayKey === selectedDayKey) ??
    activeMenu.days[0];

  const units: readonly { id: AgeUnit; label: string }[] = [
    { id: "kindergarten", label: "Детска градина" },
    { id: "nursery", label: "Ясла (1–3 г.)" },
  ];

  return (
    <section aria-labelledby="today-plate-heading" className={SURFACE}>
      <h2 id="today-plate-heading" className="section-heading">
        Днес в чинията
      </h2>
      <p className="mt-1 type-meta text-muted-foreground tabular-nums">
        Седмица {activeMenu.weekLabel}
      </p>

      {/* Unit switcher: Детска градина / Ясла */}
      <div
        role="group"
        aria-label="Избор на звено"
        className="mt-5 grid grid-cols-2"
      >
        {units.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setUnit(option.id)}
            aria-pressed={unit === option.id}
            className={cn(
              "relative min-h-11 border px-2 type-meta font-semibold transition-colors first:rounded-l-md last:-ml-px last:rounded-r-md focus-visible:z-20",
              unit === option.id
                ? "z-10 border-[var(--brand)] bg-[var(--brand)] text-white"
                : "border-input bg-white text-foreground hover:bg-[var(--brand-soft)]"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Mon–Fri quick day selector */}
      {activeMenu.hasStructuredMeals && activeMenu.days.length > 0 ? (
        <div
          role="group"
          aria-label="Избор на ден от седмицата"
          className="mt-3 grid grid-cols-5 gap-1.5"
        >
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
                  "flex min-h-14 flex-col items-center justify-center rounded-md border px-1 leading-tight transition-colors",
                  selected
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-input bg-white text-foreground hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]"
                )}
              >
                <span className="type-body leading-tight font-semibold">{day.shortLabel}</span>
                <span
                  className={cn(
                    "type-fine tabular-nums",
                    selected ? "text-white" : "text-muted-foreground"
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
        <div className="mt-7">
          <p className="type-lead font-bold text-foreground tabular-nums">
            {selectedDay.dayLabel}, {selectedDay.date}
          </p>
          {unit === "nursery" && selectedDay.hasNurseryDiff ? (
            <p className="type-meta text-muted-foreground">
              различно в Ясла
            </p>
          ) : null}

          <dl className="mt-3 divide-y divide-border border-t border-border leading-normal">
            <div className="py-3.5">
              <dt className={MEAL_TERM}>
                Закуска
                {selectedDay.breakfast.isNurseryDiff ? (
                  <span className={MEAL_UNIT_NOTE}> (Ясла)</span>
                ) : null}
              </dt>
              <dd className="text-foreground">{selectedDay.breakfast.text}</dd>
              {selectedDay.breakfast.snack10 ? (
                <dd className="mt-0.5 type-meta text-muted-foreground">
                  <span className="font-semibold text-foreground">10:00 ч.:</span>{" "}
                  {selectedDay.breakfast.snack10}
                </dd>
              ) : null}
            </div>

            <div className="py-3.5">
              <dt className={MEAL_TERM}>Обяд</dt>
              <dd className="space-y-0.5 text-foreground">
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

            <div className="py-3.5">
              <dt className={MEAL_TERM}>
                Следобедна закуска
                {selectedDay.afternoonSnack.isNurseryDiff ? (
                  <span className={MEAL_UNIT_NOTE}> (Ясла)</span>
                ) : null}
              </dt>
              <dd className="text-foreground">
                {selectedDay.afternoonSnack.text}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="mt-7 border-t border-border pt-5">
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

      <Link href="/sedmichno-menyu" className="btn-pill mt-5 w-full">
        Цялото седмично меню и алергени
      </Link>
    </section>
  );
}
