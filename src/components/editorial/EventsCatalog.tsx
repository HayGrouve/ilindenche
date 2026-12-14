"use client";

import * as React from "react";
import { Reveal } from "@/components/home/Reveal";
import { cn } from "@/lib/utils";
import { EventCard } from "./EventCard";
import {
  parseYearParam,
  splitEventsByDate,
  type EventSummary,
} from "./event-schedule";
import { formatEventCountBg, getDateYear } from "./format-bg-date";
import { useSofiaToday } from "@/components/shared/use-sofia-today";

const YEAR_BUTTON =
  "inline-flex min-h-11 items-center rounded-pill border-[1.5px] px-4 py-2 font-semibold tabular-nums transition-[background-color,border-color,color,transform] motion-safe:active:scale-[0.98]";
const YEAR_BUTTON_ON = "border-brand bg-brand text-white shadow-soft";
const YEAR_BUTTON_OFF =
  "border-input bg-white text-foreground hover:border-brand hover:bg-brand-soft hover:text-brand";
const GROUP_HEADER =
  "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-border pb-3";
const GROUP_COUNT =
  "rounded-pill bg-tint-honey px-3 py-0.5 type-meta font-semibold text-foreground tabular-nums";
const LIST_CARD = "card-dvor mt-5 divide-y divide-border px-5 sm:px-8";

function yearHref(year: string | null): string {
  return year ? `/sabitiya?year=${year}` : "/sabitiya";
}

function EventRows({
  events,
  revealKey,
  prioritySlug,
}: {
  events: readonly EventSummary[];
  revealKey: string;
  prioritySlug?: string;
}) {
  return (
    <Reveal key={revealKey} as="ul" className={LIST_CARD}>
      {events.map((event, index) => (
        <li
          key={event.slug}
          className="reveal-item"
          style={{ "--reveal-i": Math.min(index, 6) } as React.CSSProperties}
        >
          <EventCard event={event} priority={event.slug === prioritySlug} />
        </li>
      ))}
    </Reveal>
  );
}

/**
 * The /sabitiya list. Without a year: „Предстоящи събития“ (worked out in the
 * browser in Sofia time, so the split never goes stale between deploys)
 * followed by the earlier events grouped by year. `?year=2025` shows one year.
 */
export function EventsCatalog({
  events,
  buildTodayIso,
}: {
  events: readonly EventSummary[];
  buildTodayIso: string;
}) {
  const { todayIso } = useSofiaToday(buildTodayIso);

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

  const [selectedYear, setSelectedYear] = React.useState<string | null>(null);

  // `?year=` is read in the browser so the page itself stays static.
  React.useEffect(() => {
    const syncFromUrl = () =>
      setSelectedYear(parseYearParam(window.location.search, years));
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [years]);

  const selectYear = (
    event: React.MouseEvent<HTMLAnchorElement>,
    year: string | null
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    setSelectedYear(year);
    window.history.pushState(null, "", yearHref(year));
  };

  const { upcoming, past } = React.useMemo(
    () => splitEventsByDate(events, todayIso),
    [events, todayIso]
  );

  const showUpcoming = selectedYear === null && upcoming.length > 0;

  const listedEvents = React.useMemo(() => {
    if (selectedYear === null) {
      return past;
    }
    return [...upcoming, ...past]
      .filter((event) => getDateYear(event.date) === selectedYear)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [past, upcoming, selectedYear]);

  // Newest first inside each year group.
  const groups = React.useMemo(() => {
    const byYear = new Map<string, EventSummary[]>();
    for (const event of listedEvents) {
      const year = getDateYear(event.date) ?? "";
      const bucket = byYear.get(year);
      if (bucket) {
        bucket.push(event);
      } else {
        byYear.set(year, [event]);
      }
    }
    return Array.from(byYear, ([year, items]) => ({ year, items }));
  }, [listedEvents]);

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

  const shownCount =
    listedEvents.length + (showUpcoming ? upcoming.length : 0);
  const prioritySlug = showUpcoming ? upcoming[0]?.slug : listedEvents[0]?.slug;
  const YearHeading = showUpcoming ? "h3" : "h2";

  return (
    <div>
      {years.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <nav
            aria-label="Събития по година"
            className="flex flex-wrap items-center gap-2"
          >
            <a
              href={yearHref(null)}
              onClick={(event) => selectYear(event, null)}
              aria-current={selectedYear === null ? "page" : undefined}
              className={cn(
                YEAR_BUTTON,
                selectedYear === null ? YEAR_BUTTON_ON : YEAR_BUTTON_OFF
              )}
            >
              Всички години ({events.length})
            </a>
            {years.map((year) => {
              const count = events.filter(
                (event) => getDateYear(event.date) === year
              ).length;
              const active = selectedYear === year;
              return (
                <a
                  key={year}
                  href={yearHref(year)}
                  onClick={(event) => selectYear(event, year)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    YEAR_BUTTON,
                    active ? YEAR_BUTTON_ON : YEAR_BUTTON_OFF
                  )}
                >
                  {year} г. ({count})
                </a>
              );
            })}
          </nav>

          <p
            aria-live="polite"
            className="type-meta text-muted-foreground tabular-nums"
          >
            Показани: {formatEventCountBg(shownCount)}
          </p>
        </div>
      ) : null}

      <div
        className={cn(
          "flex flex-col gap-12 lg:gap-16",
          years.length > 1 && "mt-10 lg:mt-14"
        )}
      >
        {showUpcoming ? (
          <section aria-labelledby="events-upcoming">
            <div className={GROUP_HEADER}>
              <h2 id="events-upcoming" className="section-heading">
                Предстоящи събития
              </h2>
              <span className={GROUP_COUNT}>
                {formatEventCountBg(upcoming.length)}
              </span>
            </div>
            <EventRows
              events={upcoming}
              revealKey="upcoming"
              prioritySlug={prioritySlug}
            />
          </section>
        ) : null}

        {showUpcoming && past.length > 0 ? (
          <h2 className="section-heading -mb-4 lg:-mb-8">Последни събития</h2>
        ) : null}

        {groups.map((group) => {
          const headingId = `events-year-${group.year || "other"}`;
          return (
            <section key={group.year} aria-labelledby={headingId}>
              <div className={GROUP_HEADER}>
                <YearHeading
                  id={headingId}
                  className={
                    showUpcoming
                      ? "type-h3 font-bold text-foreground tabular-nums"
                      : "section-heading tabular-nums"
                  }
                >
                  {group.year ? `${group.year} г.` : "Събития"}
                </YearHeading>
                <span className={GROUP_COUNT}>
                  {formatEventCountBg(group.items.length)}
                </span>
              </div>
              <EventRows
                events={group.items}
                revealKey={`${selectedYear ?? "all"}-${group.year}`}
                prioritySlug={prioritySlug}
              />
            </section>
          );
        })}
      </div>
    </div>
  );
}
