"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  CameraIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import type { EventPost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatBgDateLong, formatPhotoCountBg } from "./format-bg-date";

function EventCoverFallback({
  date,
  isLead,
}: {
  date: string;
  isLead: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#e2efe6] via-[#edf5ef] to-[#d5e7db] p-6 text-center",
        isLead ? "min-h-[220px] lg:min-h-[320px]" : "min-h-[180px]"
      )}
    >
      <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-[var(--brand)]/8" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 size-40 rounded-full bg-[var(--brand-accent)]/18" />
      <span className="relative mb-3 inline-grid size-14 place-items-center rounded-full bg-white text-[var(--brand)] shadow-xs">
        <SparkleIcon weight="duotone" className="size-7" />
      </span>
      <span className="relative text-xs font-semibold tracking-wide text-[var(--brand)] uppercase">
        ДГ № 52 „Илинденче“
      </span>
      <span className="relative mt-1 text-sm font-medium text-muted-foreground tabular-nums">
        {formatBgDateLong(date)}
      </span>
    </div>
  );
}

export function EventCard({
  event,
  variant = "grid",
}: {
  event: EventPost;
  variant?: "lead" | "grid";
}) {
  const isLead = variant === "lead";
  const href = `/sabitiya/${event.slug}`;
  const coverAlt =
    event.coverAlt?.trim() ||
    `Снимка към „${event.title}“ – ДГ № 52 „Илинденче“`;

  if (isLead) {
    return (
      <article className="group card-dvor overflow-hidden transition-all hover:border-[var(--brand)] hover:shadow-md">
        <Link
          href={href}
          className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr]"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted lg:aspect-auto lg:h-full">
            {event.coverImage ? (
              <Image
                src={event.coverImage}
                alt={coverAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                priority
              />
            ) : (
              <EventCoverFallback date={event.date} isLead />
            )}
          </div>

          <div className="flex flex-col justify-between gap-5 p-6 sm:p-8">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--brand)]"
                >
                  Актуално събитие
                </Badge>
                <time
                  dateTime={event.date}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground tabular-nums"
                >
                  <CalendarBlankIcon
                    weight="bold"
                    className="size-4 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  {formatBgDateLong(event.date)}
                </time>
              </div>

              <h2 className="text-2xl leading-snug font-bold tracking-tight text-foreground transition-colors group-hover:text-[var(--brand)] sm:text-[1.65rem]">
                {event.title}
              </h2>

              <p className="text-base leading-relaxed text-muted-foreground">
                {event.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              {event.gallery.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground tabular-nums">
                  <CameraIcon
                    weight="bold"
                    className="size-4 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  {formatPhotoCountBg(event.gallery.length)}
                </span>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  Събитие в детската градина
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] group-hover:underline">
                Прочетете повече
                <ArrowRightIcon
                  weight="bold"
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="group card-dvor flex h-full flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md">
      <Link href={href} className="flex h-full flex-col">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
          {event.coverImage ? (
            <Image
              src={event.coverImage}
              alt={coverAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <EventCoverFallback date={event.date} isLead={false} />
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
              <time
                dateTime={event.date}
                className="inline-flex items-center gap-1.5 tabular-nums"
              >
                <CalendarBlankIcon
                  weight="bold"
                  className="size-3.5 text-[var(--brand)]"
                  aria-hidden="true"
                />
                {formatBgDateLong(event.date)}
              </time>
              {event.gallery.length > 0 ? (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CameraIcon
                    weight="bold"
                    className="size-3.5 text-[var(--brand)]"
                    aria-hidden="true"
                  />
                  {formatPhotoCountBg(event.gallery.length)}
                </span>
              ) : null}
            </div>

            <h2 className="text-lg leading-snug font-bold tracking-tight text-foreground transition-colors group-hover:text-[var(--brand)] sm:text-xl">
              {event.title}
            </h2>

            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              {event.summary}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 pt-1 text-sm font-bold text-[var(--brand)] group-hover:underline">
            Вижте събитието
            <ArrowRightIcon
              weight="bold"
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    </article>
  );
}
