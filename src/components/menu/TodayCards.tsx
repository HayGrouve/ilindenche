"use client";

import * as React from "react";
import {
  BowlFoodIcon,
  BreadIcon,
  ClockIcon,
  CookieIcon,
  CookingPotIcon,
  OrangeSliceIcon,
  SparkleIcon,
  SunHorizonIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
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
import { Badge } from "@/components/ui/badge";
import {
  DAY_PILL_SHORT_LABELS,
  countMatchingMealsInDay,
  getMatchingAllergens,
  mealHasSelectedAllergen,
} from "./menu-helpers";

export interface TodayCardsProps {
  resolvedMenu: ResolvedWeeklyMenu;
  selectedDayIndex: number;
  onSelectDay: (index: number) => void;
  todayIndex: number;
  selectedAllergens: readonly AllergenKey[];
  breadDiffersInNursery: boolean;
}

interface MealCardRowProps {
  title: string;
  subtitle?: string;
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  icon: React.ComponentType<{
    weight?: "bold" | "fill" | "regular";
    className?: string;
    "aria-hidden"?: boolean;
  }>;
  selectedAllergens: readonly AllergenKey[];
  snack10?: string;
}

function MealCardRow({
  title,
  subtitle,
  slot,
  icon: Icon,
  selectedAllergens,
  snack10,
}: MealCardRowProps) {
  const matchedAllergens = getMatchingAllergens(
    slot.allergens,
    selectedAllergens
  );
  const isHighlighted = matchedAllergens.length > 0;
  const isNurseryDiff = slot.isNurseryDiff;

  return (
    <li
      className={cn(
        "rounded-[16px] border p-4 transition-colors",
        isHighlighted
          ? "border-[#B87503] bg-[#FEF6E2] ring-1 ring-[#F3B53F]"
          : isNurseryDiff
            ? "border-dashed border-[#A66300] bg-[#FFFBF2]"
            : "border-border bg-white"
      )}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-4">
        <div className="flex shrink-0 items-center justify-between gap-2 sm:w-44 sm:flex-col sm:items-start sm:gap-1.5">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-grid size-8 shrink-0 place-items-center rounded-full",
                isHighlighted
                  ? "bg-[var(--brand-accent)] text-foreground"
                  : "bg-secondary text-[var(--brand)]"
              )}
            >
              <Icon weight="bold" className="size-4" aria-hidden={true} />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {title}
              </span>
              {subtitle ? (
                <span className="text-xs text-muted-foreground">{subtitle}</span>
              ) : null}
            </div>
          </div>

          {isNurseryDiff ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#9A5D00] bg-[#FCE8B8] px-2.5 py-0.5 text-xs font-bold text-foreground">
              <SparkleIcon weight="fill" className="size-3" aria-hidden="true" />
              Различно в Ясла
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-base leading-snug font-medium text-foreground">
            {slot.text || "—"}
          </p>

          {snack10 ? (
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--brand-soft)] px-3 py-1.5 text-sm text-foreground">
              <ClockIcon
                weight="bold"
                className="size-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span className="font-bold tabular-nums">10 ч.:</span>
              <span>{snack10}</span>
            </div>
          ) : null}

          {slot.allergens.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="sr-only">Алергени:</span>
              {slot.allergens.map((allergen) => {
                const isHit = selectedAllergens.includes(allergen);
                return (
                  <span
                    key={allergen}
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs leading-5",
                      isHit
                        ? "border-[#9A5D00] bg-[var(--brand-accent)] font-bold text-foreground"
                        : "border-border bg-[var(--brand-soft)] font-medium text-muted-foreground"
                    )}
                  >
                    {ALLERGEN_LABELS[allergen]}
                  </span>
                );
              })}
            </div>
          ) : null}

          {isHighlighted ? (
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#7A4900]">
              <WarningCircleIcon
                weight="fill"
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Съдържа:{" "}
                {matchedAllergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
              </span>
            </p>
          ) : null}
        </div>
      </div>
    </li>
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
  const showBreadNurseryBadge =
    resolvedMenu.unit === "nursery" && breadDiffersInNursery;

  return (
    <div className="flex flex-col gap-4">
      {/* 5 Mon–Fri weekday pill buttons */}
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
          const pillLabel = DAY_PILL_SHORT_LABELS[day.dayKey] ?? day.shortLabel;

          return (
            <button
              key={day.dayKey}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDay(index)}
              className={cn(
                "relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-[16px] border px-1.5 py-2 text-center transition-all sm:min-h-[72px] sm:px-3",
                isSelected
                  ? "border-[var(--brand)] bg-[var(--brand)] text-white shadow-sm"
                  : isToday
                    ? "border-[var(--brand)] bg-[#E6F2EB] text-foreground hover:bg-secondary"
                    : "border-border bg-white text-foreground hover:border-[var(--brand)] hover:bg-secondary/60"
              )}
            >
              <span className="text-sm font-bold sm:text-base">{pillLabel}</span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isSelected ? "text-white/90" : "text-muted-foreground"
                )}
              >
                {day.date}
              </span>
              {isToday ? (
                <span
                  className={cn(
                    "mt-0.5 rounded-full px-1.5 py-px text-[10px] font-bold tracking-wide uppercase",
                    isSelected
                      ? "bg-[var(--brand-accent)] text-foreground"
                      : "bg-[var(--brand)] text-white"
                  )}
                >
                  Днес
                </span>
              ) : null}

              {/* Subtle corner indicators for allergen hit or Ясла diff */}
              {dayAllergenHits > 0 ||
              (resolvedMenu.unit === "nursery" && day.hasNurseryDiff) ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 flex items-center gap-1"
                >
                  {dayAllergenHits > 0 ? (
                    <span
                      className={cn(
                        "size-2 rounded-full border",
                        isSelected
                          ? "border-foreground/40 bg-[var(--brand-accent)]"
                          : "border-[#9A5D00] bg-[var(--brand-accent)]"
                      )}
                    />
                  ) : null}
                  {resolvedMenu.unit === "nursery" && day.hasNurseryDiff ? (
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        isSelected ? "bg-white" : "bg-[#B87503]"
                      )}
                    />
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Selected Day Header & 5 Meal Cards */}
      <div className="card-dvor p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-foreground sm:text-2xl">
                {currentDay.dayLabel}, {currentDay.date}
              </h3>
              {isSelectedToday ? (
                <Badge className="rounded-full bg-[var(--brand)] px-2.5 py-0.5 text-xs font-bold text-white">
                  Днес
                </Badge>
              ) : null}
              {resolvedMenu.unit === "nursery" && currentDay.hasNurseryDiff ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#9A5D00] bg-[#FCE8B8] px-2.5 py-0.5 text-xs font-bold text-foreground">
                  <SparkleIcon
                    weight="fill"
                    className="size-3"
                    aria-hidden="true"
                  />
                  Има разлика в Ясла
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Звено {unitLabel} · седмица {resolvedMenu.weekLabel}
            </p>
          </div>

          {selectedAllergens.length > 0 &&
          mealHasSelectedAllergen(
            [
              ...currentDay.breakfast.allergens,
              ...currentDay.lunchFirst.allergens,
              ...currentDay.lunchSecond.allergens,
              ...currentDay.lunchThird.allergens,
              ...currentDay.afternoonSnack.allergens,
            ],
            selectedAllergens
          ) ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9A5D00] bg-[var(--brand-accent)] px-3 py-1 text-xs font-bold text-foreground">
              <WarningCircleIcon
                weight="fill"
                className="size-3.5"
                aria-hidden="true"
              />
              Открити маркирани алергени
            </span>
          ) : null}
        </div>

        <ul className="flex flex-col gap-3">
          <MealCardRow
            title="Закуска"
            subtitle="и подкрепителна в 10 ч."
            slot={currentDay.breakfast}
            snack10={currentDay.breakfast.snack10}
            icon={SunHorizonIcon}
            selectedAllergens={selectedAllergens}
          />
          <MealCardRow
            title="Обяд I"
            subtitle="супа / предястие"
            slot={currentDay.lunchFirst}
            icon={BowlFoodIcon}
            selectedAllergens={selectedAllergens}
          />
          <MealCardRow
            title="Обяд II"
            subtitle="основно ястие"
            slot={currentDay.lunchSecond}
            icon={CookingPotIcon}
            selectedAllergens={selectedAllergens}
          />
          <MealCardRow
            title="Обяд III"
            subtitle="десерт / плод"
            slot={currentDay.lunchThird}
            icon={OrangeSliceIcon}
            selectedAllergens={selectedAllergens}
          />
          <MealCardRow
            title="Следобедна закуска"
            slot={currentDay.afternoonSnack}
            icon={CookieIcon}
            selectedAllergens={selectedAllergens}
          />
        </ul>

        {resolvedMenu.breadNote ? (
          <div
            className={cn(
              "mt-4 flex flex-wrap items-center gap-2 rounded-[14px] border px-4 py-3 text-sm text-foreground",
              showBreadNurseryBadge
                ? "border-dashed border-[#A66300] bg-[#FFFBF2]"
                : "border-border bg-[var(--brand-soft)]"
            )}
          >
            <BreadIcon
              weight="bold"
              className="size-4 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <span className="font-bold">Хляб:</span>
            <span className="min-w-0 flex-1">{resolvedMenu.breadNote}</span>
            {showBreadNurseryBadge ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#9A5D00] bg-[#FCE8B8] px-2.5 py-0.5 text-xs font-bold text-foreground">
                Различно в Ясла
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
