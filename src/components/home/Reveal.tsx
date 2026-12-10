"use client";

import * as React from "react";

export interface RevealProps {
  /** Element to render. Defaults to a div. */
  as?: "div" | "section" | "ul" | "ol" | "li" | "article";
  className?: string;
  children: React.ReactNode;
}

/**
 * Scroll reveal, played once. The wrapper only flips a `data-reveal`
 * attribute; the motion itself is CSS (`.reveal-item` / `.reveal-pop` in
 * globals.css, transform and opacity only).
 *
 * - Server HTML has no `data-reveal`, so everything is visible without
 *   JavaScript and for crawlers.
 * - After hydration, a wrapper that is still below the fold is marked
 *   "pending" (hidden while off screen, so nothing flashes) and becomes
 *   "shown" when an IntersectionObserver sees it. No scroll listeners.
 * - With prefers-reduced-motion the wrapper is never touched.
 */
export function Reveal({ as: Tag = "div", className, children }: RevealProps) {
  const ref = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Already on screen (or scrolled past) when the page hydrates: leave it.
    if (element.getBoundingClientRect().top < window.innerHeight * 0.98) return;

    element.dataset.reveal = "pending";
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          element.dataset.reveal = "shown";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px 40px 0px" }
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);

  return React.createElement(Tag, { ref, className }, children);
}
