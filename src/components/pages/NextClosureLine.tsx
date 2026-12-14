"use client";

import * as React from "react";
import Link from "next/link";
import type { Closure } from "@/lib/types";
import {
  CLOSURE_BUILDING_LABELS,
  formatClosureRange,
  getNextClosure,
} from "./closures";
import { getSofiaTodayInfo } from "./format-bg";

export interface NextClosureLineProps {
  closures: readonly Closure[];
  /** Sofia date when the page was rendered; the browser re-checks it. */
  initialTodayIso: string;
  className?: string;
}

/**
 * „Следващ неработен ден: 24.12 – 02.01 (Коледни празници)“, worked out in the
 * browser so a page built earlier does not show a closure that has passed.
 * Renders nothing when no closure is ahead.
 */
export function NextClosureLine({
  closures,
  initialTodayIso,
  className,
}: NextClosureLineProps) {
  const [todayIso, setTodayIso] = React.useState(initialTodayIso);

  React.useEffect(() => {
    setTodayIso(getSofiaTodayInfo().isoDate);
  }, []);

  const next = getNextClosure(closures, todayIso);
  if (!next) {
    return null;
  }

  const buildingNote =
    next.building === "both"
      ? ""
      : `, ${CLOSURE_BUILDING_LABELS[next.building]}`;

  return (
    <p className={className}>
      <span className="font-semibold">Следващ неработен ден:</span>{" "}
      <Link
        href="/za-roditelite/praznichen-kalendar#nerabotni-dni"
        className="link-inline font-bold tabular-nums"
      >
        {formatClosureRange(next)}
      </Link>{" "}
      ({next.reason}
      {buildingNote})
    </p>
  );
}
