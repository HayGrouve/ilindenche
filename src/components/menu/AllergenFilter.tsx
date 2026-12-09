"use client";

import * as React from "react";
import {
  CheckIcon,
  FunnelIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { ALLERGEN_KEYS, ALLERGEN_LABELS, type AllergenKey } from "@/lib/types";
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
  const hasSelection = selectedAllergens.length > 0;
  const statusSummary = formatAllergenHighlightSummary(
    selectedAllergens,
    matchCount
  );

  return (
    <section
      aria-labelledby="allergen-filter-heading"
      className="rounded-[var(--radius-card)] border border-border bg-white p-4 sm:p-5 print:hidden"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
              <FunnelIcon weight="bold" className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="allergen-filter-heading"
                className="text-sm font-bold text-foreground sm:text-base"
              >
                Отбележете алергени
              </h2>
              <p className="text-xs text-muted-foreground">
                Изберете един или повече алергени, за да ги маркирате в менюто.
              </p>
            </div>
          </div>

          {hasSelection ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-[var(--brand)] hover:bg-secondary"
            >
              <XIcon weight="bold" className="size-3.5" aria-hidden="true" />
              Изчистете избора
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Списък с алергени за маркиране"
          className="flex flex-wrap items-center gap-2"
        >
          {ALLERGEN_KEYS.map((key) => {
            const active = selectedAllergens.includes(key);
            const label = ALLERGEN_LABELS[key];

            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onToggle(key)}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                  active
                    ? "border-[#9A5D00] bg-[var(--brand-accent)] font-bold text-foreground shadow-xs"
                    : "border-border bg-[var(--brand-soft)]/70 font-medium text-foreground hover:border-[var(--brand)] hover:bg-secondary"
                )}
              >
                {active ? (
                  <CheckIcon
                    weight="bold"
                    className="size-4 shrink-0 text-foreground"
                    aria-hidden="true"
                  />
                ) : null}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            hasSelection
              ? "flex items-start gap-2 rounded-[var(--radius-sm)] border border-[#B87503] bg-[#FEF6E2] px-3.5 py-2.5 text-sm font-medium text-foreground"
              : "sr-only"
          )}
        >
          {hasSelection ? (
            <>
              <WarningCircleIcon
                weight="fill"
                className="mt-0.5 size-4 shrink-0 text-[#9A5D00]"
                aria-hidden="true"
              />
              <span>{statusSummary}</span>
            </>
          ) : (
            "Няма избрани алергени за маркиране."
          )}
        </div>
      </div>
    </section>
  );
}
