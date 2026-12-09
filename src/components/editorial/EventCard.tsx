"use client";

import Image from "next/image";
import Link from "next/link";
import { getBgDateParts } from "@/components/pages/format-bg";
import type { EventPost } from "@/lib/types";
import { formatBgDateLong } from "./format-bg-date";

/**
 * One event as a list row (same pattern as the homepage „Последни събития“):
 * big day number + month/year, title link, two-line summary, optional cover.
 * The whole row is the link target through the title's ::after overlay.
 */
export function EventCard({
  event,
  priority = false,
}: {
  event: EventPost;
  priority?: boolean;
}) {
  const href = `/sabitiya/${event.slug}`;
  const coverAlt =
    event.coverAlt?.trim() ||
    `Снимка към „${event.title}“ – ДГ № 52 „Илинденче“`;
  const dateParts = getBgDateParts(event.date);

  return (
    <article className="group relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-5 py-8 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:gap-x-8 lg:py-10">
      <time dateTime={event.date} className="block text-foreground tabular-nums">
        <span className="sr-only">{formatBgDateLong(event.date)}</span>
        {dateParts ? (
          <span aria-hidden="true" className="block">
            <span className="block type-h1 leading-none font-extrabold text-[var(--brand)]">
              {dateParts.day}
            </span>
            <span className="mt-1.5 block type-meta leading-snug font-semibold">
              {dateParts.monthName}{" "}
              <span className="block sm:inline">{dateParts.year}</span>
            </span>
          </span>
        ) : null}
      </time>

      <div className="min-w-0">
        <h3 className="type-lead font-bold text-foreground sm:type-h3">
          <Link
            href={href}
            className="rounded-sm decoration-[1.5px] underline-offset-4 transition-colors group-hover:text-[var(--brand)] group-hover:underline after:absolute after:inset-0"
          >
            {event.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 max-w-[68ch] text-foreground">
          {event.summary}
        </p>
      </div>

      {event.coverImage ? (
        <div className="relative hidden aspect-[4/3] w-50 shrink-0 overflow-hidden rounded-md bg-[var(--mint-strong)] sm:block">
          <Image
            src={event.coverImage}
            alt={coverAlt}
            fill
            sizes="200px"
            className="object-cover"
            priority={priority}
          />
        </div>
      ) : null}
    </article>
  );
}
