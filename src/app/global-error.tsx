"use client";

import * as React from "react";
import "./globals.css";

/**
 * Shown for every crash, of a page or of the root layout. Replaces the whole
 * document, so it names the kindergarten itself. Uses no site components,
 * since one of them may be what failed, and stays readable without the
 * stylesheet.
 *
 * There is no error.tsx on purpose, although it would keep the header and
 * footer: with one in src/app, hydration failed at random (React #418) in 10
 * of 591 page loads with delayed scripts. Without it: 0 of 967; with only this
 * file: 0 of 362. Measure again before adding one (Next 15.5, December 2026).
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
          <p className="type-lead font-bold">
            Детска градина № 52 „Илинденче“, София
          </p>
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="mt-6 type-h1 font-extrabold outline-none"
          >
            Възникна грешка
          </h1>
          <p className="mt-5 max-w-[65ch] type-lead">
            Страницата не може да се покаже в момента. Моля, опитайте отново.
            Ако грешката се повтори, продължете от началната страница или се
            свържете с нас.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            {/* A full reload, not reset(): reset() only renders the same data
                and scripts again, so it cannot fix a failed request or old
                scripts after a new deploy. The links are plain <a> for the
                same reason. */}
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
            <a href="/kontakti" className="link-text">
              Свържете се с нас
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
