"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BowlFoodIcon,
  CookieIcon,
  FilePdfIcon,
  ForkKnifeIcon,
  SparkleIcon,
  SunHorizonIcon,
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
      <section
        aria-labelledby="today-plate-heading"
        className="card-dvor flex h-full flex-col justify-between p-6 shadow-xs"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[var(--brand)]">
            <span className="inline-grid size-9 place-items-center rounded-full bg-[var(--brand-accent)] text-foreground">
              <BowlFoodIcon weight="bold" className="size-5" aria-hidden="true" />
            </span>
            <h2 id="today-plate-heading" className="text-xl font-bold text-foreground">
              Днес в чинията
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Актуалното седмично меню се публикува всяка седмица за звената
            „Детска градина“ и „Ясла“.
          </p>
        </div>
        <div className="mt-6">
          <Link href="/sedmichno-menyu" className="btn-pill w-full">
            Към седмичното меню
            <ArrowRightIcon weight="bold" className="size-4" aria-hidden="true" />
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

  return (
    <section
      aria-labelledby="today-plate-heading"
      className="card-dvor flex h-full flex-col justify-between overflow-hidden shadow-xs"
    >
      <div>
        {/* Card top header */}
        <div className="border-b border-border bg-[var(--brand-soft)]/70 px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-[var(--brand-accent)] text-foreground">
                <BowlFoodIcon weight="bold" className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="today-plate-heading"
                  className="text-lg leading-tight font-bold text-foreground sm:text-xl"
                >
                  Днес в чинията
                </h2>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  Седмица {activeMenu.weekLabel}
                </p>
              </div>
            </div>
            {isSelectedToday ? (
              <span className="rounded-full bg-[var(--brand)] px-2.5 py-0.5 text-xs font-bold text-white">
                Днес
              </span>
            ) : null}
          </div>

          {/* Unit switcher: Детска градина / Ясла */}
          <div
            role="group"
            aria-label="Избор на звено"
            className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border border-border bg-white p-1"
          >
            <button
              type="button"
              onClick={() => setUnit("kindergarten")}
              aria-pressed={unit === "kindergarten"}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm",
                unit === "kindergarten"
                  ? "bg-[var(--brand)] text-white"
                  : "text-foreground hover:bg-secondary"
              )}
            >
              Детска градина
            </button>
            <button
              type="button"
              onClick={() => setUnit("nursery")}
              aria-pressed={unit === "nursery"}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm",
                unit === "nursery"
                  ? "bg-[var(--brand)] text-white"
                  : "text-foreground hover:bg-secondary"
              )}
            >
              Ясла (1–3 г.)
            </button>
          </div>

          {/* Mon–Fri quick day selector */}
          {activeMenu.hasStructuredMeals && activeMenu.days.length > 0 ? (
            <div
              role="group"
              aria-label="Избор на ден от седмицата"
              className="mt-3 grid grid-cols-5 gap-1"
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
                      "flex flex-col items-center rounded-[10px] border px-1 py-1.5 text-xs transition-colors",
                      selected
                        ? "border-[var(--brand)] bg-[var(--brand)] font-bold text-white"
                        : "border-border bg-white text-foreground hover:border-[var(--brand)]/50 hover:bg-secondary/60"
                    )}
                  >
                    <span>{day.shortLabel}</span>
                    <span
                      className={cn(
                        "text-[10px] tabular-nums",
                        selected ? "text-white/85" : "text-muted-foreground"
                      )}
                    >
                      {isToday ? "днес" : day.date}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Meal list or PDF fallback */}
        <div className="p-5 sm:p-6">
          {activeMenu.hasStructuredMeals && selectedDay ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-foreground tabular-nums">
                  {selectedDay.dayLabel}, {selectedDay.date}
                </p>
                {unit === "nursery" && selectedDay.hasNurseryDiff ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-accent)]/35 px-2.5 py-0.5 text-[11px] font-bold text-foreground">
                    <SparkleIcon weight="fill" className="size-3" aria-hidden="true" />
                    различно в Ясла
                  </span>
                ) : null}
              </div>

              <dl className="space-y-3 text-sm">
                <div className="rounded-[14px] bg-[var(--brand-soft)]/70 p-3">
                  <dt className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                    <SunHorizonIcon weight="bold" className="size-3.5" aria-hidden="true" />
                    Закуска
                    {selectedDay.breakfast.isNurseryDiff ? (
                      <span className="ml-auto rounded-full bg-[var(--brand-accent)] px-2 py-0.5 text-[10px] font-bold text-foreground normal-case">
                        Ясла
                      </span>
                    ) : null}
                  </dt>
                  <dd className="leading-snug font-medium text-foreground">
                    {selectedDay.breakfast.text}
                  </dd>
                  {selectedDay.breakfast.snack10 ? (
                    <dd className="mt-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">10:00 ч.:</span>{" "}
                      {selectedDay.breakfast.snack10}
                    </dd>
                  ) : null}
                </div>

                <div className="rounded-[14px] bg-[var(--brand-soft)]/70 p-3">
                  <dt className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                    <ForkKnifeIcon weight="bold" className="size-3.5" aria-hidden="true" />
                    Обяд
                  </dt>
                  <dd className="space-y-1 text-foreground">
                    {selectedDay.lunchFirst.text ? (
                      <p className="leading-snug">
                        <span className="font-semibold text-muted-foreground">I:</span>{" "}
                        {selectedDay.lunchFirst.text}
                      </p>
                    ) : null}
                    {selectedDay.lunchSecond.text ? (
                      <p className="leading-snug">
                        <span className="font-semibold text-muted-foreground">II:</span>{" "}
                        {selectedDay.lunchSecond.text}
                      </p>
                    ) : null}
                    {selectedDay.lunchThird.text ? (
                      <p className="leading-snug">
                        <span className="font-semibold text-muted-foreground">III:</span>{" "}
                        {selectedDay.lunchThird.text}
                      </p>
                    ) : null}
                  </dd>
                </div>

                <div className="rounded-[14px] bg-[var(--brand-soft)]/70 p-3">
                  <dt className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--brand)] uppercase">
                    <CookieIcon weight="bold" className="size-3.5" aria-hidden="true" />
                    Следобедна закуска
                    {selectedDay.afternoonSnack.isNurseryDiff ? (
                      <span className="ml-auto rounded-full bg-[var(--brand-accent)] px-2 py-0.5 text-[10px] font-bold text-foreground normal-case">
                        Ясла
                      </span>
                    ) : null}
                  </dt>
                  <dd className="leading-snug font-medium text-foreground">
                    {selectedDay.afternoonSnack.text}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="space-y-3 rounded-[14px] bg-[var(--brand-soft)] p-4">
              <p className="text-sm leading-relaxed text-foreground">
                Менюто за тази седмица е публикувано в PDF формат.
              </p>
              {activeMenu.pdfUrl ? (
                <a
                  href={activeMenu.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill-outline text-xs"
                >
                  <FilePdfIcon weight="bold" className="size-4" aria-hidden="true" />
                  Изтеглете PDF меню
                </a>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Footer link to full menu */}
      <div className="border-t border-border bg-white px-5 py-4 sm:px-6">
        <Link href="/sedmichno-menyu" className="btn-pill w-full">
          Цялото седмично меню и алергени
          <ArrowRightIcon weight="bold" className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
