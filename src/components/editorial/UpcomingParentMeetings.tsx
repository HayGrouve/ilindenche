"use client";

import { EventCard } from "./EventCard";
import { splitEventsByDate, type EventSummary } from "./event-schedule";
import { useSofiaToday } from "@/components/shared/use-sofia-today";

/**
 * Parent-meeting Събития that are still ahead (today included), soonest
 * first, worked out in the browser in Sofia time. Renders nothing once they
 * have all passed.
 */
export function UpcomingParentMeetings({
  events,
  buildTodayIso,
}: {
  events: readonly EventSummary[];
  buildTodayIso: string;
}) {
  const { todayIso } = useSofiaToday(buildTodayIso);
  const { upcoming } = splitEventsByDate(events, todayIso);

  if (upcoming.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="upcoming-parent-meetings">
      <h2 id="upcoming-parent-meetings" className="section-heading">
        Предстоящи родителски срещи
      </h2>
      <ul className="card-dvor mt-5 divide-y divide-border px-5 sm:px-8">
        {upcoming.map((event) => (
          <li key={event.slug}>
            <EventCard event={event} />
          </li>
        ))}
      </ul>
    </section>
  );
}
