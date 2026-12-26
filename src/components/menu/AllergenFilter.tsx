"use client";

import * as React from "react";
import { ALLERGEN_KEYS, ALLERGEN_LABELS, type AllergenKey } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { formatAllergenHighlightSummary } from "./menu-helpers";

export interface AllergenFilterProps {
  selectedAllergens: readonly AllergenKey[];
  onToggle: (allergen: AllergenKey) => void;
  onClear: () => void;
  matchCount: number;
}

export function AllergenFilter({
  selectedAllergens,
  onToggle,
  onClear,
  matchCount,
}: AllergenFilterProps) {
  // Unique per instance: the menu page renders one for phones, one for md+.
  const headingId = React.useId();
  const hasSelection = selectedAllergens.length > 0;
  const statusSummary = formatAllergenHighlightSummary(
    selectedAllergens,
    matchCount
  );

  return (
    <section
      aria-labelledby={headingId}
      className="print:hidden"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2
          id={headingId}
          className="type-h3 font-bold text-foreground"
        >
          Отбележете алергени
        </h2>
        {hasSelection ? (
          <button type="button" onClick={onClear} className="link-text">
            Изчистете избора
          </button>
        ) : null}
      </div>
      <p className="type-meta text-muted-foreground">
        Изберете един или повече алергени, за да ги маркирате в менюто.
      </p>

      <div
        role="group"
        aria-label="Списък с алергени за маркиране"
        className="mt-4 flex flex-wrap gap-2"
      >
        {ALLERGEN_KEYS.map((key) => {
          const active = selectedAllergens.includes(key);

          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(key)}
              className={cn(
                "min-h-11 rounded-pill text-foreground transition-[background-color,border-color,transform] duration-150 active:scale-[0.97]",
                // Selected: marigold, a 2px ink edge and bold text (not colour alone)
                active
                  ? "border-2 border-foreground bg-brand-accent px-[calc(1rem-1px)] font-bold hover:bg-brand-accent-hover"
                  : "border border-input bg-white px-4 font-semibold hover:border-brand hover:bg-brand-soft"
              )}
            >
              {ALLERGEN_LABELS[key]}
            </button>
          );
        })}
      </div>

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={cn(
          hasSelection ? "mt-4 font-semibold text-foreground" : "sr-only"
        )}
      >
        {hasSelection ? statusSummary : "Няма избрани алергени за маркиране."}
      </p>
    </section>
  );
}
