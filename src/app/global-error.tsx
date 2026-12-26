"use client";

import * as React from "react";
import "./globals.css";

/**
 * Last resort: replaces the whole document when the root layout itself fails
 * (header, footer, banner). Uses no site components, since one of them may be
 * what failed, and stays readable without the stylesheet.
 */
export default function GlobalError({ error }: { error: Error }) {
  const titleRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    console.error(error);
    // Focus makes screen readers announce the swapped document.
    titleRef.current?.focus();
  }, [error]);

  return (
    // The layout that loads Sofia Sans is gone; without this the text is serif.
    <html
      lang="bg"
      style={{ fontFamily: 'system-ui, "Segoe UI", "Noto Sans", sans-serif' }}
    >
      <body className="bg-background text-foreground">
        <title>Възникна грешка – ДГ № 52 „Илинденче“ – София</title>
        <main className="mx-auto w-full max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
          <p className="type-lead font-bold">ДГ № 52 „Илинденче“</p>
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="mt-6 type-h1 font-extrabold outline-none"
          >
            Възникна грешка
          </h1>
          <p className="mt-5 max-w-[65ch] type-lead">
            Сайтът не може да се покаже в момента. Моля, опитайте отново след
            малко.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            {/* A full reload, not reset(): see error.tsx. */}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-pill"
            >
              Опитайте отново
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="btn-pill-outline">
              Начало
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
