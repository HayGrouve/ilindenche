"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";

export interface CopyEmailButtonProps {
  email: string;
}

export function CopyEmailButton({ email }: CopyEmailButtonProps) {
  const [status, setStatus] = React.useState<"idle" | "copied" | "failed">(
    "idle"
  );
  const copied = status === "copied";
  const failed = status === "failed";

  // Only the success label times out; the failure text stays while the visitor copies.
  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      // Permission denied, or no navigator.clipboard outside HTTPS
      setStatus("failed");
    }
  };

  return (
    <>
      <button type="button" onClick={handleCopy} className="btn-pill-outline">
        {copied ? (
          <>
            <CheckIcon className="size-5 shrink-0" aria-hidden="true" />
            Копирано
          </>
        ) : (
          <>
            <CopyIcon className="size-5 shrink-0" aria-hidden="true" />
            Копирайте имейла
          </>
        )}
      </button>
      {/* Announces the result once; the button label alone is not re-read.
          A failure is also visible, on its own line under the button, with the
          address as plain text. w-0 min-w-full: it wraps instead of
          stretching the card. */}
      <span
        role="status"
        className={
          failed ? "w-0 min-w-full type-meta break-words" : "sr-only"
        }
      >
        {copied ? "Имейлът е копиран." : null}
        {failed ? (
          <>
            Имейлът не можа да се копира. Маркирайте адреса и го копирайте:{" "}
            <strong className="font-bold select-all">{email}</strong>
          </>
        ) : null}
      </span>
    </>
  );
}
