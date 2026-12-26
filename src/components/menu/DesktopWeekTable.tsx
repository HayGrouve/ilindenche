"use client";

import * as React from "react";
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
  NURSERY_DIFF_CLASS,
  getMatchingAllergens,
} from "./menu-helpers";

export interface DesktopWeekTableProps {
  resolvedMenu: ResolvedWeeklyMenu;
  todayIndex: number;
  selectedAllergens: readonly AllergenKey[];
  breadDiffersInNursery: boolean;
}

const HEAD_CELL = "px-4 py-3 type-meta font-semibold text-foreground";

function MealTableCell({
  slot,
  snack10,
  selectedAllergens,
}: {
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  snack10?: string;
  selectedAllergens: readonly AllergenKey[];
}) {
  const matchedAllergens = getMatchingAllergens(
    slot.allergens,
    selectedAllergens
  );

  return (
    <td className="px-4 py-4 align-top leading-normal text-foreground">
      {slot.isNurseryDiff ? (
        <p className={NURSERY_DIFF_CLASS}>Различно в Ясла</p>
      ) : null}

      <p>{slot.text || "—"}</p>

      {snack10 ? (
        <p className="mt-1 type-meta text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">
            10 ч.:
          </span>{" "}
          {snack10}
        </p>
      ) : null}

      {slot.allergens.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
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
          Съдържа: {matchedAllergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
        </p>
      ) : null}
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
  const showBreadNurseryNote =
    resolvedMenu.unit === "nursery" && breadDiffersInNursery;

  return (
    <div className="card-dvor overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-brand px-5 py-5 text-white sm:px-7">
        <h2 className="type-h3 font-bold">Седмична таблица · {unitLabel}</h2>
        <p className="font-semibold tabular-nums">
          Седмица {resolvedMenu.weekLabel}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <caption className="sr-only">
            Седмично меню за звено {unitLabel} за седмица{" "}
            {resolvedMenu.weekLabel}
          </caption>
          <thead>
            <tr className="border-b border-border bg-band-warm">
              <th scope="col" className={cn(HEAD_CELL, "w-[136px] sm:pl-7")}>
                Ден
              </th>
              <th scope="col" className={cn(HEAD_CELL, "w-[22%]")}>
                Закуска и 10 ч.
              </th>
              <th scope="col" className={cn(HEAD_CELL, "w-[17%]")}>
                Обяд I
              </th>
              <th scope="col" className={cn(HEAD_CELL, "w-[21%]")}>
                Обяд II
              </th>
              <th scope="col" className={cn(HEAD_CELL, "w-[10%]")}>
                Обяд III
              </th>
              <th scope="col" className={cn(HEAD_CELL, "w-[18%]")}>
                Следобедна закуска
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {resolvedMenu.days.map((day, index) => {
              const isToday = index === todayIndex;

              return (
                <tr
                  key={day.dayKey}
                  className={isToday ? "bg-band-sun/45" : undefined}
                >
                  {/* Today: a sunlit row, a marigold bar on its edge and a
                      honey „днес“ tag (never the wash alone). */}
                  <th
                    scope="row"
                    className={cn(
                      "relative px-4 py-4 align-top leading-normal sm:pl-7",
                      isToday &&
                        "before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-brand-accent"
                    )}
                  >
                    <span className="block font-bold text-foreground">
                      {day.dayLabel}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 type-meta font-medium text-muted-foreground tabular-nums">
                      {day.date}
                      {isToday ? (
                        <span className="inline-flex items-center rounded-pill bg-tint-honey px-2.5 py-0.5 type-fine font-bold text-ink-honey">
                          днес
                        </span>
                      ) : null}
                    </span>
                  </th>

                  {day.closedNote ? (
                    <td
                      colSpan={5}
                      className="px-4 py-4 align-top type-lead font-semibold text-foreground"
                    >
                      {day.closedNote}
                    </td>
                  ) : (
                    <>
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
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {resolvedMenu.breadNote ? (
        <p className="border-t border-border px-5 py-4 text-foreground sm:px-7">
          <span className="font-bold">Хляб:</span> {resolvedMenu.breadNote}
          {showBreadNurseryNote ? (
            <span className={NURSERY_DIFF_CLASS}> · Различно в Ясла</span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
