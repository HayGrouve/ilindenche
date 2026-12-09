"use client";

import * as React from "react";
import Link from "next/link";
import { XIcon } from "@phosphor-icons/react";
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

  const linkClass =
    "font-bold underline decoration-[1.5px] underline-offset-[3px] hover:decoration-2";

  return (
    <div
      role="region"
      aria-label="Извънредно съобщение"
      className="border-b border-[var(--brand-accent)] bg-[var(--band-warm)] text-foreground"
    >
      <div className="mx-auto flex max-w-6xl items-start gap-4 px-5 py-2 lg:px-8">
        <p className="min-w-0 flex-1 py-2 type-body leading-snug">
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
          onClick={() => setDismissed(true)}
          aria-label="Затворете извънредното съобщение"
          className="inline-grid size-10 shrink-0 place-items-center rounded-md text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-foreground"
        >
          <XIcon className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
