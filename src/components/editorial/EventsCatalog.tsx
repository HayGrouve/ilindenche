"use client";

import * as React from "react";
import { Reveal } from "@/components/home/Reveal";
import type { EventPost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EventCard } from "./EventCard";
import { formatEventCountBg, getDateYear } from "./format-bg-date";

const YEAR_BUTTON =
  "inline-flex min-h-11 items-center rounded-pill border-[1.5px] px-4 py-2 font-semibold tabular-nums transition-[background-color,border-color,color,transform] motion-safe:active:scale-[0.98]";
const YEAR_BUTTON_ON = "border-brand bg-brand text-white shadow-soft";
const YEAR_BUTTON_OFF =
  "border-input bg-white text-foreground hover:border-brand hover:bg-brand-soft hover:text-brand";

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
      <section className="card-dvor p-6 sm:p-8">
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
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-border pb-3">
                <h2 id={headingId} className="section-heading tabular-nums">
                  {group.year ? `${group.year} г.` : "Събития"}
                </h2>
                <span className="rounded-pill bg-tint-honey px-3 py-0.5 type-meta font-semibold text-foreground tabular-nums">
                  {formatEventCountBg(group.items.length)}
                </span>
              </div>
              <Reveal
                key={`${selectedYear}-${group.year}`}
                as="ul"
                className="card-dvor mt-5 divide-y divide-border px-5 sm:px-8"
              >
                {group.items.map((event, index) => (
                  <li
                    key={event.slug}
                    className="reveal-item"
                    style={
                      { "--reveal-i": Math.min(index, 6) } as React.CSSProperties
                    }
                  >
                    <EventCard
                      event={event}
                      priority={event.slug === firstSlug}
                    />
                  </li>
                ))}
              </Reveal>
            </section>
          );
        })}
      </div>
    </div>
  );
}
