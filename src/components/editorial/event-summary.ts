import { BUILDING_LABELS, type EventPost } from "@/lib/types";
import type { EventSummary } from "./event-schedule";

/** Strips an event down to what a list row shows (server side). */
export function toEventSummary(event: EventPost): EventSummary {
  return {
    slug: event.slug,
    title: event.title,
    date: event.date,
    summary: event.summary,
    coverImage: event.coverImage,
    coverAlt: event.coverAlt,
    time: event.time,
    buildingLabel: event.building ? BUILDING_LABELS[event.building] : undefined,
  };
}
