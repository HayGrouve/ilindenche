"use client";

import * as React from "react";
import Link from "next/link";
import { MegaphoneIcon, XIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { classifySafeHref } from "@/components/shared/url-safety";

export interface AnnouncementBannerProps {
  /** Whether the emergency / urgent notice is active. */
  active?: boolean;
  /** Short Bulgarian notice text (formal „Вие“ voice). */
  message?: string;
  /** Optional internal or external link for more details. */
  linkHref?: string;
  /** Optional link label. Defaults to „Повече информация“. */
  linkLabel?: string;
}

export function AnnouncementBanner({
  active = false,
  message = "",
  linkHref,
  linkLabel = "Повече информация",
}: AnnouncementBannerProps) {
  const [dismissed, setDismissed] = React.useState(false);

  if (!active || dismissed || !message.trim()) {
    return null;
  }

  const classifiedLink = linkHref ? classifySafeHref(linkHref) : null;

  return (
    <div
      role="region"
      aria-label="Извънредно съобщение"
      className="px-4 pt-3 sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 rounded-[var(--radius-sm)] bg-[var(--brand-accent)] px-4 py-2.5 text-sm text-foreground shadow-xs">
        <MegaphoneIcon
          weight="fill"
          className="size-5 shrink-0 text-foreground"
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 leading-snug">
          <strong className="font-bold">Извънредно съобщение:</strong>{" "}
          {message}
          {classifiedLink ? (
            <>
              {" "}
              {classifiedLink.kind === "external" ? (
                <a
                  href={classifiedLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline decoration-foreground/50 underline-offset-2 hover:decoration-foreground"
                >
                  {linkLabel}
                  <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                  <span className="sr-only"> (отваря се в нов прозорец)</span>
                </a>
              ) : classifiedLink.kind === "contact" ||
                classifiedLink.kind === "hash" ? (
                <a
                  href={classifiedLink.href}
                  className="inline-flex items-center gap-1 font-bold underline decoration-foreground/50 underline-offset-2 hover:decoration-foreground"
                >
                  {linkLabel}
                  <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                </a>
              ) : classifiedLink.kind === "internal" ? (
                <Link
                  href={classifiedLink.href}
                  className="inline-flex items-center gap-1 font-bold underline decoration-foreground/50 underline-offset-2 hover:decoration-foreground"
                >
                  {linkLabel}
                  <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="font-bold">{linkLabel}</span>
              )}
            </>
          ) : null}
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Затворете извънредното съобщение"
          className="inline-grid size-8 shrink-0 place-items-center rounded-full text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-foreground"
        >
          <XIcon weight="bold" className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
