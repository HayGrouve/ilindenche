"use client";

import * as React from "react";
import Link from "next/link";
import { XIcon } from "@phosphor-icons/react";
import { classifySafeHref } from "@/components/shared/url-safety";
import { useSofiaToday } from "@/components/shared/use-sofia-today";
import type { AnnouncementKind } from "@/lib/types";
import {
  ANNOUNCEMENT_KIND_LABELS,
  getAnnouncementDismissKey,
  getPreHydrationHideScript,
  isAnnouncementCurrent,
} from "./announcement-helpers";

export interface AnnouncementBannerProps {
  /** Whether the notice is switched on in the CMS. */
  active?: boolean;
  /** „Извънредно“ or „Информация“: drives the bold prefix. */
  kind?: AnnouncementKind;
  /** Short Bulgarian notice text (formal „Вие“ voice). */
  message?: string;
  /** Optional internal or external link for more details. */
  linkHref?: string;
  /** Optional link label. Defaults to „Повече информация“. */
  linkLabel?: string;
  /** Last day (`YYYY-MM-DD`, Sofia time, inclusive) the notice is shown. */
  showUntil?: string;
  /** Sofia date at render time on the server; the browser re-checks it. */
  initialTodayIso: string;
}

function readDismissed(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(key: string): void {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Storage blocked (private mode, policy): the banner just closes for now.
  }
}

export function AnnouncementBanner({
  active = false,
  kind = "urgent",
  message = "",
  linkHref,
  linkLabel = "Повече информация",
  showUntil,
  initialTodayIso,
}: AnnouncementBannerProps) {
  const dismissKey = getAnnouncementDismissKey({
    message,
    linkHref,
    linkLabel,
  });
  const [dismissed, setDismissed] = React.useState(false);
  // The page is built ahead of time: the end date is checked against the
  // live Sofia date, and an earlier dismissal in this tab after hydration.
  const { todayIso } = useSofiaToday(initialTodayIso);

  React.useEffect(() => {
    if (readDismissed(dismissKey)) {
      setDismissed(true);
    }
  }, [dismissKey]);

  const expired = !isAnnouncementCurrent(showUntil, todayIso);

  if (!active || dismissed || expired || !message.trim()) {
    return null;
  }

  const kindLabel = ANNOUNCEMENT_KIND_LABELS[kind];
  const classifiedLink = linkHref ? classifySafeHref(linkHref) : null;

  const linkClass =
    "font-bold underline decoration-[1.5px] underline-offset-[3px] hover:decoration-2";

  const handleDismiss = () => {
    writeDismissed(dismissKey);
    setDismissed(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label={kindLabel}
        // Stable hook for print CSS; the label changes with the kind.
        data-announcement=""
        // The inline script below may add `hidden` before hydration.
        suppressHydrationWarning
        className="border-b border-brand-accent bg-band-warm text-foreground"
      >
        <div className="mx-auto flex max-w-6xl items-start gap-4 px-5 py-2 lg:px-8">
          <p className="min-w-0 flex-1 py-2 type-body leading-snug">
            <strong className="font-bold">{kindLabel}:</strong> {message}
            {classifiedLink ? (
              <>
                {" "}
                {classifiedLink.kind === "external" ? (
                  <a
                    href={classifiedLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {linkLabel}
                    <span className="sr-only"> (отваря се в нов прозорец)</span>
                  </a>
                ) : classifiedLink.kind === "contact" ||
                  classifiedLink.kind === "hash" ? (
                  <a href={classifiedLink.href} className={linkClass}>
                    {linkLabel}
                  </a>
                ) : classifiedLink.kind === "internal" ? (
                  <Link href={classifiedLink.href} className={linkClass}>
                    {linkLabel}
                  </Link>
                ) : (
                  <span className="font-bold">{linkLabel}</span>
                )}
              </>
            ) : null}
          </p>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={
              kind === "urgent"
                ? "Затворете извънредното съобщение"
                : "Затворете съобщението"
            }
            className="inline-grid size-10 shrink-0 place-items-center rounded-md text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-foreground"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: getPreHydrationHideScript(dismissKey, showUntil),
        }}
      />
    </>
  );
}
