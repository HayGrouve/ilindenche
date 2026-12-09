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
      className="btn-pill-outline"
      aria-live="polite"
    >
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
  );
}
