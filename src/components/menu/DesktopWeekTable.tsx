"use client";

import * as React from "react";
import {
  BreadIcon,
  ClockIcon,
  SparkleIcon,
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
import { getMatchingAllergens } from "./menu-helpers";

export interface DesktopWeekTableProps {
  resolvedMenu: ResolvedWeeklyMenu;
  todayIndex: number;
  selectedAllergens: readonly AllergenKey[];
  breadDiffersInNursery: boolean;
}

function MealTableCell({
  slot,
  snack10,
  selectedAllergens,
}: {
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  snack10?: string;
  selectedAllergens: readonly AllergenKey[];
}) {
  const matched = getMatchingAllergens(slot.allergens, selectedAllergens);
  const isHighlighted = matched.length > 0;
  const isNurseryDiff = slot.isNurseryDiff;

  return (
    <td
      className={cn(
        "border-b border-border px-3.5 py-3.5 align-top text-sm leading-relaxed text-foreground transition-colors",
        isHighlighted &&
          "bg-[#FEF6E2] shadow-[inset_3px_0_0_0_#B87503]",
        !isHighlighted &&
          isNurseryDiff &&
          "bg-[#FFFBF2] outline-1 -outline-offset-2 outline-dashed outline-[#A66300]",
        isHighlighted &&
          isNurseryDiff &&
          "outline-1 -outline-offset-2 outline-dashed outline-[#9A5D00]"
      )}
    >
      <div className="flex flex-col gap-2">
        {isNurseryDiff ? (
          <span className="inline-flex w-fit items-center gap-1 rounded-full border border-dashed border-[#9A5D00] bg-[#FCE8B8] px-2 py-0.5 text-[11px] font-bold leading-4 text-foreground">
            <SparkleIcon weight="fill" className="size-3" aria-hidden="true" />
            Различно в Ясла
          </span>
        ) : null}

        <p className="font-medium text-foreground">{slot.text || "—"}</p>

        {snack10 ? (
          <p className="inline-flex items-start gap-1 text-xs leading-snug text-foreground/90">
            <ClockIcon
              weight="bold"
              className="mt-0.5 size-3.5 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <span>
              <strong className="font-bold tabular-nums">10 ч.:</strong>{" "}
              {snack10}
            </span>
          </p>
        ) : null}

        {slot.allergens.length > 0 ? (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {slot.allergens.map((allergen) => {
              const isHit = selectedAllergens.includes(allergen);
              return (
                <span
                  key={allergen}
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-px text-[11px] leading-4",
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
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#7A4900]">
            <WarningCircleIcon
              weight="fill"
              className="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              {matched.map((key) => ALLERGEN_LABELS[key]).join(", ")}
            </span>
          </p>
        ) : null}
      </div>
    </td>
  );
}

export function DesktopWeekTable({
  resolvedMenu,
  todayIndex,
  selectedAllergens,
  breadDiffersInNursery,
}: DesktopWeekTableProps) {
  const unitLabel = AGE_UNIT_LABELS[resolvedMenu.unit];
  const hasAnyNurseryDiff =
    resolvedMenu.unit === "nursery" &&
    (resolvedMenu.days.some((day) => day.hasNurseryDiff) ||
      breadDiffersInNursery);
  const showBreadNurseryBadge =
    resolvedMenu.unit === "nursery" && breadDiffersInNursery;

  return (
    <div className="card-dvor overflow-hidden shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-white px-5 py-4">
        <div>
          <h3 className="text-lg font-bold text-foreground">
            Седмична таблица · {unitLabel}
          </h3>
          <p className="text-sm text-muted-foreground">
            Седмица {resolvedMenu.weekLabel}
          </p>
        </div>

        {hasAnyNurseryDiff ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#A66300] bg-[#FFFBF2] px-3 py-1 text-xs font-semibold text-foreground">
            <SparkleIcon
              weight="fill"
              className="size-3.5 text-[#9A5D00]"
              aria-hidden="true"
            />
            <span>
              Клетките с пунктирна рамка се различават от звено Детска градина
            </span>
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <caption className="sr-only">
            Седмично меню за звено {unitLabel} за седмица{" "}
            {resolvedMenu.weekLabel}
          </caption>
          <thead>
            <tr className="border-b-2 border-[var(--brand)]/25 bg-[var(--brand-soft)]">
              <th
                scope="col"
                className="w-[128px] px-4 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Ден
              </th>
              <th
                scope="col"
                className="w-[22%] px-3.5 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Закуска и 10 ч.
              </th>
              <th
                scope="col"
                className="w-[16%] px-3.5 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Обяд I
              </th>
              <th
                scope="col"
                className="w-[21%] px-3.5 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Обяд II
              </th>
              <th
                scope="col"
                className="w-[11%] px-3.5 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Обяд III
              </th>
              <th
                scope="col"
                className="w-[18%] px-3.5 py-3 text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Следобедна закуска
              </th>
            </tr>
          </thead>
          <tbody>
            {resolvedMenu.days.map((day, index) => {
              const isToday = index === todayIndex;

              return (
                <tr
                  key={day.dayKey}
                  className={cn(
                    isToday
                      ? "bg-[#EBF4EE]/85"
                      : "bg-white hover:bg-[var(--brand-soft)]/40"
                  )}
                >
                  <th
                    scope="row"
                    className={cn(
                      "border-b border-border px-4 py-3.5 align-top font-bold text-foreground",
                      isToday && "shadow-[inset_4px_0_0_0_var(--brand)]"
                    )}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-foreground">
                        {day.dayLabel}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        {day.date}
                      </span>
                      {isToday ? (
                        <Badge className="mt-0.5 w-fit rounded-full bg-[var(--brand)] px-2 py-0 text-[11px] font-bold text-white">
                          Днес
                        </Badge>
                      ) : null}
                    </div>
                  </th>

                  <MealTableCell
                    slot={day.breakfast}
                    snack10={day.breakfast.snack10}
                    selectedAllergens={selectedAllergens}
                  />
                  <MealTableCell
                    slot={day.lunchFirst}
                    selectedAllergens={selectedAllergens}
                  />
                  <MealTableCell
                    slot={day.lunchSecond}
                    selectedAllergens={selectedAllergens}
                  />
                  <MealTableCell
                    slot={day.lunchThird}
                    selectedAllergens={selectedAllergens}
                  />
                  <MealTableCell
                    slot={day.afternoonSnack}
                    selectedAllergens={selectedAllergens}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {resolvedMenu.breadNote ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 border-t border-border px-5 py-3.5 text-sm text-foreground",
            showBreadNurseryBadge ? "bg-[#FFFBF2]" : "bg-[var(--brand-soft)]/70"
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
  );
}
