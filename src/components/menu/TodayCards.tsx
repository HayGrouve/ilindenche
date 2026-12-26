"use client";

import * as React from "react";
import {
  BowlFoodIcon,
  BowlSteamIcon,
  BreadIcon,
  CalendarXIcon,
  CookieIcon,
  OrangeSliceIcon,
  type Icon,
} from "@phosphor-icons/react";
import {
  AGE_UNIT_LABELS,
  ALLERGEN_LABELS,
  type AllergenKey,
} from "@/lib/domain";
import type {
  ResolvedBreakfastSlot,
  ResolvedMealSlot,
  ResolvedWeeklyMenu,
} from "@/lib/menu-parser";
import { cn } from "@/lib/utils";
import {
  ALLERGEN_TAG_CLASS,
  ALLERGEN_TAG_HIT_CLASS,
  ALLERGEN_TAG_IDLE_CLASS,
  DAY_PILL_SHORT_LABELS,
  NURSERY_DIFF_CLASS,
  countMatchingMealsInDay,
  getMatchingAllergens,
} from "./menu-helpers";

export interface TodayCardsProps {
  resolvedMenu: ResolvedWeeklyMenu;
  selectedDayIndex: number;
  onSelectDay: (index: number) => void;
  todayIndex: number;
  selectedAllergens: readonly AllergenKey[];
  breadDiffersInNursery: boolean;
}

/** The three mealtimes keep the tints of „Днес в чинията“ on the homepage:
    honey for breakfast, leaf for lunch, apricot for the afternoon snack. */
const DISC_BREAKFAST = "bg-tint-honey text-ink-honey";
const DISC_LUNCH = "bg-mint-strong text-brand";
const DISC_AFTERNOON = "bg-tint-apricot text-ink-apricot";

/** The marigold marker of a day that has a dish with a picked allergen. The
    ink edge keeps it readable on white, on the honey „днес“ cell and on the
    green marker of the chosen day. */
const ALLERGEN_DAY_BAR =
  "h-1.5 rounded-pill border border-foreground bg-brand-accent";

interface MealRowProps {
  /** Position in the list: staggers the re-plate animation (`--meal-i`). */
  index: number;
  icon: Icon;
  discClassName: string;
  title: string;
  subtitle?: string;
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  selectedAllergens: readonly AllergenKey[];
  snack10?: string;
}

function MealRow({
  index,
  icon: MealIcon,
  discClassName,
  title,
  subtitle,
  slot,
  selectedAllergens,
  snack10,
}: MealRowProps) {
  const matchedAllergens = getMatchingAllergens(
    slot.allergens,
    selectedAllergens
  );

  return (
    <div
      className="meal-row py-4 sm:grid sm:grid-cols-[15rem_1fr] sm:items-start sm:gap-x-6"
      style={{ "--meal-i": index } as React.CSSProperties}
    >
      <dt className="flex items-start gap-2.5 leading-normal">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            discClassName
          )}
        >
          <MealIcon weight="fill" className="size-5" />
        </span>
        {/* One line of text centres on the disc; more lines start at its top. */}
        <span className="flex min-h-9 min-w-0 flex-col justify-center">
          <span className="type-meta font-semibold text-brand">{title}</span>
          {subtitle ? (
            <span className="type-meta text-muted-foreground">{subtitle}</span>
          ) : null}
          {slot.isNurseryDiff ? (
            <span className={NURSERY_DIFF_CLASS}>Различно в Ясла</span>
          ) : null}
        </span>
      </dt>

      <dd className="mt-2 leading-normal text-foreground sm:mt-0 sm:pt-1.5">
        <p>{slot.text || "—"}</p>

        {snack10 ? (
          <p className="mt-0.5 type-meta text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">
              10 ч.:
            </span>{" "}
            {snack10}
          </p>
        ) : null}

        {slot.allergens.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="sr-only">Алергени:</span>
            {slot.allergens.map((allergen) => (
              <span
                key={allergen}
                className={cn(
                  ALLERGEN_TAG_CLASS,
                  selectedAllergens.includes(allergen)
                    ? ALLERGEN_TAG_HIT_CLASS
                    : ALLERGEN_TAG_IDLE_CLASS
                )}
              >
                {ALLERGEN_LABELS[allergen]}
              </span>
            ))}
          </div>
        ) : null}

        {matchedAllergens.length > 0 ? (
          <p className="sr-only">
            Съдържа:{" "}
            {matchedAllergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
          </p>
        ) : null}
      </dd>
    </div>
  );
}

/** A day the kindergarten is closed: the editor's note replaces the meals. */
export function ClosedDayNote({
  note,
  className,
}: {
  note: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 border-t border-border py-5",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey"
      >
        <CalendarXIcon className="size-5" />
      </span>
      <p className="type-lead font-semibold text-foreground">{note}</p>
    </div>
  );
}

export function TodayCards({
  resolvedMenu,
  selectedDayIndex,
  onSelectDay,
  todayIndex,
  selectedAllergens,
  breadDiffersInNursery,
}: TodayCardsProps) {
  const safeIndex = Math.min(
    Math.max(selectedDayIndex, 0),
    Math.max(resolvedMenu.days.length - 1, 0)
  );
  const currentDay = resolvedMenu.days[safeIndex];

  if (!currentDay) {
    return null;
  }

  const isSelectedToday = safeIndex === todayIndex;
  const unitLabel = AGE_UNIT_LABELS[resolvedMenu.unit];
  const showBreadNurseryNote =
    resolvedMenu.unit === "nursery" && breadDiffersInNursery;
  return (
    <div className="card-dvor overflow-hidden">
      {/* Selected day on a solid green title block */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-brand px-5 py-5 text-white sm:px-7">
        <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 type-h3 font-bold tabular-nums">
          {currentDay.dayLabel}, {currentDay.date}
          {isSelectedToday ? (
            <span className="inline-flex items-center rounded-pill bg-tint-honey px-3 py-0.5 type-fine font-bold text-ink-honey">
              днес
            </span>
          ) : null}
        </h2>
        <p className="font-semibold tabular-nums">
          Звено {unitLabel} · седмица {resolvedMenu.weekLabel}
        </p>
      </div>

      <div className="p-5 sm:p-7">
        {/* Mon–Fri day cells: a green marker slides under the chosen day
            (`.day-marker` expects exactly this 5-column, gap-1.5 grid), the
            cells themselves stay put. */}
        <div
          role="group"
          aria-label="Изберете ден от седмицата"
          className="relative grid grid-cols-5 gap-1.5"
        >
          <span
            aria-hidden="true"
            className="day-marker z-0"
            style={{ "--day-index": safeIndex } as React.CSSProperties}
          />
          {resolvedMenu.days.map((day, index) => {
            const isSelected = index === safeIndex;
            const isToday = index === todayIndex;
            const dayAllergenHits = countMatchingMealsInDay(
              day,
              selectedAllergens
            );
            const cellLabel =
              DAY_PILL_SHORT_LABELS[day.dayKey] ?? day.shortLabel;

            return (
              <button
                key={day.dayKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectDay(index)}
                className={cn(
                  "relative z-10 flex min-h-[3.75rem] flex-col items-center justify-center rounded-md border px-1 pb-1 leading-tight transition-[color,border-color,background-color,transform] duration-200 active:scale-[0.96]",
                  isSelected
                    ? "border-transparent font-bold text-white"
                    : isToday
                      ? "border-brand-accent bg-tint-honey/55 text-foreground hover:border-brand hover:bg-tint-honey/80"
                      : "border-input text-foreground hover:border-brand hover:text-brand"
                )}
              >
                <span className="type-body leading-tight font-semibold">
                  {cellLabel}
                </span>
                <span
                  className={cn(
                    "type-fine tabular-nums",
                    isSelected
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

                {/* Marigold bar: this day has a dish with a picked allergen */}
                {dayAllergenHits > 0 ? (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        ALLERGEN_DAY_BAR,
                        "absolute inset-x-2 bottom-1"
                      )}
                    />
                    <span className="sr-only">
                      , маркирани ястия: {dayAllergenHits}
                    </span>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Key for the marigold bar under a day cell */}
        {selectedAllergens.length > 0 ? (
          <p
            aria-hidden="true"
            className="mt-3 flex items-center gap-2 type-meta text-muted-foreground"
          >
            <span className={cn(ALLERGEN_DAY_BAR, "w-6 shrink-0")} />
            Дни с маркирани ястия
          </p>
        ) : null}

        {resolvedMenu.unit === "nursery" && currentDay.hasNurseryDiff ? (
          <p className={cn(NURSERY_DIFF_CLASS, "mt-5")}>Има разлика в Ясла</p>
        ) : null}
        {currentDay.closedNote ? (
          <ClosedDayNote note={currentDay.closedNote} className="mt-6" />
        ) : (
          // Re-keyed per unit + day so the meals re-plate (`.meal-row`).
          <dl
            key={`${resolvedMenu.unit}-${currentDay.dayKey}`}
            className={cn(
              "divide-y divide-border border-t border-border",
              resolvedMenu.unit === "nursery" && currentDay.hasNurseryDiff
                ? "mt-2"
                : "mt-6"
            )}
          >
            <MealRow
              index={0}
              icon={BreadIcon}
              discClassName={DISC_BREAKFAST}
              title="Закуска"
              subtitle="и подкрепителна в 10 ч."
              slot={currentDay.breakfast}
              snack10={currentDay.breakfast.snack10}
              selectedAllergens={selectedAllergens}
            />
            <MealRow
              index={1}
              icon={BowlSteamIcon}
              discClassName={DISC_LUNCH}
              title="Обяд I"
              subtitle="супа / предястие"
              slot={currentDay.lunchFirst}
              selectedAllergens={selectedAllergens}
            />
            <MealRow
              index={2}
              icon={BowlFoodIcon}
              discClassName={DISC_LUNCH}
              title="Обяд II"
              subtitle="основно ястие"
              slot={currentDay.lunchSecond}
              selectedAllergens={selectedAllergens}
            />
            <MealRow
              index={3}
              icon={CookieIcon}
              discClassName={DISC_LUNCH}
              title="Обяд III"
              subtitle="десерт / плод"
              slot={currentDay.lunchThird}
              selectedAllergens={selectedAllergens}
            />
            <MealRow
              index={4}
              icon={OrangeSliceIcon}
              discClassName={DISC_AFTERNOON}
              title="Следобедна закуска"
              slot={currentDay.afternoonSnack}
              selectedAllergens={selectedAllergens}
            />
          </dl>
        )}

        {resolvedMenu.breadNote ? (
          <p className="border-t border-border pt-4 text-foreground">
            <span className="font-bold">Хляб:</span> {resolvedMenu.breadNote}
            {showBreadNurseryNote ? (
              <span className={NURSERY_DIFF_CLASS}> · Различно в Ясла</span>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
