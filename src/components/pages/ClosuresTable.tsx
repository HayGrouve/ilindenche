"use client";

import * as React from "react";
import type { Closure } from "@/lib/types";
import {
  CLOSURE_BUILDING_LABELS,
  formatClosureRange,
  getUpcomingClosures,
} from "./closures";
import { getSofiaTodayInfo } from "./format-bg";

export const CLOSURES_ANCHOR = "nerabotni-dni";

export interface ClosuresTableProps {
  closures: readonly Closure[];
  /** Sofia date when the page was rendered; the browser re-checks it. */
  initialTodayIso: string;
}

/**
 * Dated list of the days the kindergarten is closed. Past periods drop out
 * in the browser, so a page built weeks ago still shows only what is ahead.
 * Renders nothing when no closure is left.
 */
export function ClosuresTable({ closures, initialTodayIso }: ClosuresTableProps) {
  const [todayIso, setTodayIso] = React.useState(initialTodayIso);

  React.useEffect(() => {
    setTodayIso(getSofiaTodayInfo().isoDate);
  }, []);

  const upcoming = getUpcomingClosures(closures, todayIso);
  if (upcoming.length === 0) {
    return null;
  }

  const showDuty = upcoming.some((closure) => closure.dutyKindergarten);

  return (
    <section
      id={CLOSURES_ANCHOR}
      aria-labelledby={`${CLOSURES_ANCHOR}-heading`}
      className="scroll-mt-28"
    >
      <h2 id={`${CLOSURES_ANCHOR}-heading`} className="section-heading">
        Неработни дни
      </h2>
      <p className="mt-3 max-w-[65ch]">
        В тези дни детската градина не работи в посочената сграда.
      </p>
      <div className="card-dvor mt-5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-band-warm">
                <th scope="col" className="px-4 py-3.5 type-meta font-bold text-foreground">
                  Дати
                </th>
                <th scope="col" className="px-4 py-3.5 type-meta font-bold text-foreground">
                  Повод
                </th>
                <th scope="col" className="px-4 py-3.5 type-meta font-bold text-foreground">
                  Сграда
                </th>
                {showDuty ? (
                  <th scope="col" className="px-4 py-3.5 type-meta font-bold text-foreground">
                    Дежурна детска градина
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {upcoming.map((closure) => (
                <tr key={`${closure.from}-${closure.to}-${closure.building}-${closure.reason}`}>
                  <td className="px-4 py-3.5 align-top font-semibold whitespace-nowrap tabular-nums">
                    {formatClosureRange(closure, { withYear: true })}
                  </td>
                  <td className="px-4 py-3.5 align-top">{closure.reason}</td>
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    {CLOSURE_BUILDING_LABELS[closure.building]}
                  </td>
                  {showDuty ? (
                    <td className="px-4 py-3.5 align-top">
                      {closure.dutyKindergarten ?? ""}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
