"use client";

import Link from "next/link";
import { useSofiaToday } from "@/components/shared/use-sofia-today";
import type { Closure } from "@/lib/types";
import { BUILDING_CHOICE_LABELS } from "@/components/shared/building-choices";
import {
  CLOSURES_ANCHOR,
  formatClosureRange,
  getNextClosure,
  isClosureOngoing,
} from "./closures";

export interface NextClosureLineProps {
  closures: readonly Closure[];
  /** Sofia date when the page was rendered; the browser re-checks it. */
  initialTodayIso: string;
  className?: string;
}

/**
 * „Следващ неработен ден: 24.12 – 02.01 (Коледни празници)“, or, while the
 * period is under way, „Днес детската градина не работи: …“. Worked out in
 * the browser so a page built earlier does not show a closure that has
 * passed. Renders nothing when no closure is ahead.
 */
export function NextClosureLine({
  closures,
  initialTodayIso,
  className,
}: NextClosureLineProps) {
  const { todayIso, isLive } = useSofiaToday(initialTodayIso);

  const next = getNextClosure(closures, todayIso);
  if (!next) {
    return null;
  }

  const singleBuilding =
    next.building === "both" ? null : BUILDING_CHOICE_LABELS[next.building];
  // „Днес“ only from the live date, never from the build date.
  const ongoing = isLive && isClosureOngoing(next, todayIso);

  return (
    <p className={className}>
      <span className="font-semibold">
        {ongoing
          ? singleBuilding
            ? `Днес детската градина не работи в ${singleBuilding}:`
            : "Днес детската градина не работи:"
          : "Следващ неработен ден:"}
      </span>{" "}
      <Link
        href={`/za-roditelite/praznichen-kalendar#${CLOSURES_ANCHOR}`}
        className="link-inline font-bold tabular-nums"
      >
        {formatClosureRange(next)}
      </Link>{" "}
      ({next.reason}
      {singleBuilding && !ongoing ? `, ${singleBuilding}` : ""})
    </p>
  );
}
