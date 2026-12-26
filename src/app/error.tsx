"use client";

import * as React from "react";
import { InnerPageBand } from "@/components/pages/page-parts";

/**
 * Shown when a page fails to render. Rendered inside the root layout, so the
 * header, footer and Извънредно съобщение stay. Never import `@/lib/content`
 * (node:fs) or values from `@/lib/types` (zod) here: this ships to the browser.
 *
 * The links are plain <a>, not <Link>: a client navigation to the page that
 * just failed would leave this one on screen. For the same reason there is no
 * <PageHeader>, whose breadcrumbs use <Link>.
 */
export default function ErrorPage({ error }: { error: Error }) {
  const titleRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    console.error(error);
    // The page was swapped without a navigation: focus makes screen readers
    // read the new title and brings it into view.
    titleRef.current?.focus();
  }, [error]);

  return (
    <InnerPageBand>
      <div className="pt-10 lg:pt-14">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="type-h1 font-extrabold text-foreground outline-none"
        >
          Възникна грешка
        </h1>
        <p className="mt-5 max-w-[65ch] type-lead text-foreground">
          Страницата не може да се покаже в момента. Моля, опитайте отново. Ако
          грешката се повтори, продължете от началната страница или се свържете
          с нас.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          {/* A full reload, not reset(): reset() only renders the same data and
              scripts again, so it cannot fix a failed request or old scripts
              after a new deploy. */}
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
      </div>
    </InnerPageBand>
  );
}
