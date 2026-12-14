"use client";

import type * as React from "react";
import Link from "next/link";
import { Reveal } from "@/components/home/Reveal";
import { BAND_PADDING, PAGE_CONTAINER } from "@/components/pages/page-parts";
import { EventCard } from "./EventCard";
import { splitEventsByDate, type EventSummary } from "./event-schedule";
import { useSofiaToday } from "./use-sofia-today";

const BAND_HEADER =
  "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2";

/** How many rows each list on the home page shows. */
export const HOME_EVENTS_LIMIT = 3;

function EventRows({ events }: { events: readonly EventSummary[] }) {
  return (
    <Reveal as="ul" className="mt-4 divide-y divide-border">
      {events.map((event, index) => (
        <li
          key={event.slug}
          className="reveal-item"
          style={{ "--reveal-i": index } as React.CSSProperties}
        >
          <EventCard event={event} />
        </li>
      ))}
    </Reveal>
  );
}

/**
 * Home page Събития band: „Предстоящи събития“ (only when there are any) above
 * „Последни събития“. The split is worked out in the browser in Sofia time,
 * so it stays right between deploys; the first render uses the build day.
 */
export function HomeEventsBand({
  events,
  buildTodayIso,
}: {
  /** Candidates from `selectEventsForLiveSplit` (no body text). */
  events: readonly EventSummary[];
  buildTodayIso: string;
}) {
  const todayIso = useSofiaToday(buildTodayIso);
  const { upcoming, past } = splitEventsByDate(events, todayIso);
  const nextEvents = upcoming.slice(0, HOME_EVENTS_LIMIT);
  const recentEvents = past.slice(0, HOME_EVENTS_LIMIT);

  return (
    <section aria-labelledby="latest-events-heading" className="bg-white">
      <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
        {nextEvents.length > 0 ? (
          <div className="mb-12 lg:mb-16">
            <div className={BAND_HEADER}>
              <h2 id="upcoming-events-heading" className="section-heading">
                Предстоящи събития
              </h2>
            </div>
            <EventRows events={nextEvents} />
          </div>
        ) : null}

        <div className={BAND_HEADER}>
          <h2 id="latest-events-heading" className="section-heading">
            Последни събития
          </h2>
          <div className="flex items-baseline gap-6">
            <Link href="/galeriya" className="link-text">
              Галерия
            </Link>
            <Link href="/sabitiya" className="link-text">
              Всички събития
            </Link>
          </div>
        </div>

        {recentEvents.length === 0 ? (
          <p className="mt-8 max-w-[60ch]">
            Все още няма публикувани събития. Следете този раздел за предстоящи
            празници и инициативи в детската градина.
          </p>
        ) : (
          <EventRows events={recentEvents} />
        )}
      </div>
    </section>
  );
}
