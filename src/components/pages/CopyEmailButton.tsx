"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";

export interface CopyEmailButtonProps {
  email: string;
}

export function CopyEmailButton({ email }: CopyEmailButtonProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: focus/ignore if clipboard permission unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-[var(--brand)] hover:bg-secondary"
      aria-live="polite"
    >
      {copied ? (
        <>
          <CheckIcon weight="bold" className="size-3.5 text-[var(--brand)]" aria-hidden="true" />
          Копирано
        </>
      ) : (
        <>
          <CopyIcon weight="bold" className="size-3.5 text-[var(--brand)]" aria-hidden="true" />
          Копирайте имейла
        </>
      )}
    </button>
  );
}
