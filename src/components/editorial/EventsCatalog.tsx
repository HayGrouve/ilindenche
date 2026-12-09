"use client";

import * as React from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import type { EventPost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EventCard } from "./EventCard";
import { formatEventCountBg, getDateYear } from "./format-bg-date";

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

  if (events.length === 0) {
    return (
      <section className="card-dvor flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="inline-grid size-12 place-items-center rounded-full bg-secondary text-[var(--brand)]">
          <CalendarBlankIcon
            weight="duotone"
            className="size-6"
            aria-hidden="true"
          />
        </span>
        <h2 className="text-lg font-bold text-foreground">
          Все още няма публикувани събития
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Тук ще откривате празниците, изложбите и споделените моменти от живота
          в ДГ № 52 „Илинденче“.
        </p>
      </section>
    );
  }

  const [leadEvent, ...remainingEvents] = filteredEvents;

  return (
    <div className="flex flex-col gap-6">
      {years.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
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
                "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                selectedYear === "all"
                  ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                  : "border-border bg-white text-foreground hover:border-[var(--brand)] hover:bg-secondary/60"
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
                    "rounded-full border px-4 py-1.5 text-sm font-semibold tabular-nums transition-colors",
                    active
                      ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                      : "border-border bg-white text-foreground hover:border-[var(--brand)] hover:bg-secondary/60"
                  )}
                >
                  {year} г. ({count})
                </button>
              );
            })}
          </div>

          <p
            aria-live="polite"
            className="text-sm font-medium text-muted-foreground tabular-nums"
          >
            Показани: {formatEventCountBg(filteredEvents.length)}
          </p>
        </div>
      ) : null}

      {leadEvent ? <EventCard event={leadEvent} variant="lead" /> : null}

      {remainingEvents.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {remainingEvents.map((event) => (
            <EventCard key={event.slug} event={event} variant="grid" />
          ))}
        </div>
      ) : null}
    </div>
  );
}
