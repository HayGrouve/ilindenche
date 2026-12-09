"use client";

import * as React from "react";
import type { EventPost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EventCard } from "./EventCard";
import { formatEventCountBg, getDateYear } from "./format-bg-date";

const YEAR_BUTTON =
  "inline-flex min-h-11 items-center rounded-md border-[1.5px] px-4 py-2 font-semibold tabular-nums transition-colors";
const YEAR_BUTTON_ON = "border-[var(--brand)] bg-[var(--brand)] text-white";
const YEAR_BUTTON_OFF =
  "border-input bg-white text-foreground hover:border-[var(--brand)] hover:text-[var(--brand)]";

export function EventsCatalog({ events }: { events: readonly EventPost[] }) {
  const years = React.useMemo(() => {
    const yearSet = new Set<string>();
    for (const event of events) {
      const year = getDateYear(event.date);
      if (year) {
        yearSet.add(year);
      }
    }
    return Array.from(yearSet).sort((a, b) => b.localeCompare(a));
  }, [events]);

  const [selectedYear, setSelectedYear] = React.useState<string>("all");

  const filteredEvents = React.useMemo(() => {
    if (selectedYear === "all") {
      return events;
    }
    return events.filter((event) => getDateYear(event.date) === selectedYear);
  }, [events, selectedYear]);

  // Events arrive newest first; keep that order inside each year group.
  const groups = React.useMemo(() => {
    const byYear = new Map<string, EventPost[]>();
    for (const event of filteredEvents) {
      const year = getDateYear(event.date) ?? "";
      const bucket = byYear.get(year);
      if (bucket) {
        bucket.push(event);
      } else {
        byYear.set(year, [event]);
      }
    }
    return Array.from(byYear, ([year, items]) => ({ year, items }));
  }, [filteredEvents]);

  if (events.length === 0) {
    return (
      <section className="border-t-2 border-foreground pt-8">
        <h2 className="type-h3 font-bold text-foreground">
          Все още няма публикувани събития
        </h2>
        <p className="mt-3 max-w-[65ch] text-foreground">
          Тук ще откривате празниците, изложбите и споделените моменти от живота
          в ДГ № 52 „Илинденче“.
        </p>
      </section>
    );
  }

  const firstSlug = filteredEvents[0]?.slug;

  return (
    <div>
      {years.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div
            role="group"
            aria-label="Филтриране на събитията по година"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setSelectedYear("all")}
              aria-pressed={selectedYear === "all"}
              className={cn(
                YEAR_BUTTON,
                selectedYear === "all" ? YEAR_BUTTON_ON : YEAR_BUTTON_OFF
              )}
            >
              Всички години ({events.length})
            </button>
            {years.map((year) => {
              const count = events.filter(
                (event) => getDateYear(event.date) === year
              ).length;
              const active = selectedYear === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => setSelectedYear(year)}
                  aria-pressed={active}
                  className={cn(
                    YEAR_BUTTON,
                    active ? YEAR_BUTTON_ON : YEAR_BUTTON_OFF
                  )}
                >
                  {year} г. ({count})
                </button>
              );
            })}
          </div>

          <p
            aria-live="polite"
            className="type-meta text-muted-foreground tabular-nums"
          >
            Показани: {formatEventCountBg(filteredEvents.length)}
          </p>
        </div>
      ) : null}

      <div
        className={cn(
          "flex flex-col gap-12 lg:gap-16",
          years.length > 1 && "mt-10 lg:mt-14"
        )}
      >
        {groups.map((group) => {
          const headingId = `events-year-${group.year || "other"}`;
          return (
            <section key={group.year} aria-labelledby={headingId}>
              <h2
                id={headingId}
                className="section-heading border-b-2 border-foreground pb-4 tabular-nums"
              >
                {group.year ? `${group.year} г.` : "Събития"}
              </h2>
              <ul className="divide-y divide-border">
                {group.items.map((event) => (
                  <li key={event.slug}>
                    <EventCard
                      event={event}
                      priority={event.slug === firstSlug}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
