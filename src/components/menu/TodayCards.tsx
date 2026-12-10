"use client";

import * as React from "react";
import {
  AGE_UNIT_LABELS,
  ALLERGEN_LABELS,
  type AllergenKey,
} from "@/lib/types";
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

interface MealRowProps {
  title: string;
  subtitle?: string;
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  selectedAllergens: readonly AllergenKey[];
  snack10?: string;
}

function MealRow({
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
    <div className="py-4 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-x-6">
      <dt className="leading-normal">
        <span className="type-meta font-semibold text-brand">{title}</span>
        {subtitle ? (
          <span className="type-meta text-muted-foreground sm:block">
            <span className="sm:hidden"> </span>
            {subtitle}
          </span>
        ) : null}
        {slot.isNurseryDiff ? (
          <span className={cn(NURSERY_DIFF_CLASS, "block")}>
            Различно в Ясла
          </span>
        ) : null}
      </dt>

      <dd className="mt-0.5 leading-normal text-foreground sm:mt-0">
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
        <h3 className="type-h3 font-bold tabular-nums">
          {currentDay.dayLabel}, {currentDay.date}
          {isSelectedToday ? <span className="font-medium"> · днес</span> : null}
        </h3>
        <p className="font-semibold tabular-nums">
          Звено {unitLabel} · седмица {resolvedMenu.weekLabel}
        </p>
      </div>

      <div className="p-5 sm:p-7">
        {/* Mon–Fri day cells */}
        <div
          role="group"
          aria-label="Изберете ден от седмицата"
          className="grid grid-cols-5 gap-1.5 sm:gap-2"
        >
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
                  "relative flex min-h-14 flex-col items-center justify-center overflow-hidden rounded-md border px-1 leading-tight transition-colors",
                  isSelected
                    ? "border-brand bg-brand text-white"
                    : "border-input bg-white text-foreground hover:border-brand hover:bg-brand-soft"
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
                        ? "font-semibold text-brand"
                        : "text-muted-foreground"
                  )}
                >
                  {isToday ? "днес" : day.date}
                </span>

                {/* Marigold bar: this day has a dish with a picked allergen */}
                {dayAllergenHits > 0 ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 bg-brand-accent"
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
            <span className="h-1 w-6 shrink-0 bg-brand-accent" />
            Дни с маркирани ястия
          </p>
        ) : null}

        {resolvedMenu.unit === "nursery" && currentDay.hasNurseryDiff ? (
          <p className={cn(NURSERY_DIFF_CLASS, "mt-5")}>Има разлика в Ясла</p>
        ) : null}
        <dl
          className={cn(
            "divide-y divide-border border-t-2 border-foreground",
            resolvedMenu.unit === "nursery" && currentDay.hasNurseryDiff
              ? "mt-2"
              : "mt-6"
          )}
        >
          <MealRow
            title="Закуска"
            subtitle="и подкрепителна в 10 ч."
            slot={currentDay.breakfast}
            snack10={currentDay.breakfast.snack10}
            selectedAllergens={selectedAllergens}
          />
          <MealRow
            title="Обяд I"
            subtitle="супа / предястие"
            slot={currentDay.lunchFirst}
            selectedAllergens={selectedAllergens}
          />
          <MealRow
            title="Обяд II"
            subtitle="основно ястие"
            slot={currentDay.lunchSecond}
            selectedAllergens={selectedAllergens}
          />
          <MealRow
            title="Обяд III"
            subtitle="десерт / плод"
            slot={currentDay.lunchThird}
            selectedAllergens={selectedAllergens}
          />
          <MealRow
            title="Следобедна закуска"
            slot={currentDay.afternoonSnack}
            selectedAllergens={selectedAllergens}
          />
        </dl>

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
