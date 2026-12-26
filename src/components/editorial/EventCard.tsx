"use client";

import { SiteImage } from "@/components/shared/SiteImage";
import Link from "next/link";
import { getBgDateParts } from "@/components/pages/format-bg";
import { formatEventPlaceAndTime, type EventSummary } from "./event-schedule";
import { formatBgDateLong } from "./format-bg-date";

/**
 * One event as a list row (same pattern as the homepage „Последни събития“):
 * honey date tile (day number + month/year), title link, two-line summary,
 * optional time and Сграда, optional cover.
 * The whole row is the link target through the title's ::after overlay.
 */
export function EventCard({
  event,
  priority = false,
}: {
  event: EventSummary;
  priority?: boolean;
}) {
  const href = `/sabitiya/${event.slug}`;
  const coverAlt =
    event.coverAlt?.trim() ||
    `Снимка към „${event.title}“, ДГ № 52 „Илинденче“`;
  const dateParts = getBgDateParts(event.date);
  const placeAndTime = formatEventPlaceAndTime(event);

  return (
    <article className="group relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-5 py-8 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto] sm:gap-x-8 lg:py-10">
      <time
        dateTime={event.date}
        className="block rounded-md bg-band-warm px-1 py-3 text-center text-foreground tabular-nums sm:py-4"
      >
        <span className="sr-only">{formatBgDateLong(event.date)}</span>
        {dateParts ? (
          <span aria-hidden="true" className="block">
            <span className="block type-h1 leading-none font-extrabold text-brand">
              {dateParts.day}
            </span>
            <span className="mt-1.5 block type-fine leading-snug font-semibold sm:type-meta">
              {dateParts.monthName}
              <span className="block font-medium">{dateParts.year}</span>
            </span>
          </span>
        ) : null}
      </time>

      <div className="min-w-0">
        <h3 className="type-lead font-bold text-foreground sm:type-h3">
          <Link
            href={href}
            className="link-cover"
          >
            {event.title}
          </Link>
        </h3>
        {placeAndTime ? (
          <p className="mt-1.5 type-meta font-semibold text-foreground">
            {placeAndTime}
          </p>
        ) : null}
        <p className="mt-2 line-clamp-2 max-w-[68ch] text-foreground">
          {event.summary}
        </p>
      </div>

      {event.coverImage ? (
        <div className="relative hidden aspect-[4/3] w-50 shrink-0 overflow-hidden rounded-2xl bg-mint-strong sm:block">
          <SiteImage
            src={event.coverImage}
            alt={coverAlt}
            fill
            sizes="200px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            priority={priority}
          />
        </div>
      ) : null}
    </article>
  );
}
