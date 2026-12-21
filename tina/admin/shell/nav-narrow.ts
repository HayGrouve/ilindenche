/**
 * Below the desktop width Tina's nav opens with ☰ and stays open after an
 * entry is picked (the same page component stays mounted, e.g. from one
 * collection list to another). Close it right after a link in it is used,
 * through its own ✕ button (the first child of the nav holds the header with
 * that button), so Tina's open/closed state stays in step.
 */

interface ElementLike {
  closest(selector: string): ElementLike | null;
  querySelector(selector: string): { click(): void } | null;
  classList: { contains(name: string): boolean };
  isConnected: boolean;
}

export interface NarrowNavOptions {
  navSelector: string;
  desktopMinWidth: number;
}

export function closeNavAfterPick(
  doc: Pick<Document, "addEventListener" | "removeEventListener">,
  win: Pick<Window, "innerWidth" | "setTimeout">,
  { navSelector, desktopMinWidth }: NarrowNavOptions
): () => void {
  const onClick = (event: Event) => {
    if (win.innerWidth >= desktopMinWidth) return;
    const target = event.target as ElementLike | null;
    const link = typeof target?.closest === "function" ? target.closest("a[href]") : null;
    const nav = link?.closest(navSelector);
    if (!nav || nav.classList.contains("hidden")) return;
    // Let the link navigate first; a remounted page brings a closed nav.
    win.setTimeout(() => {
      if (!nav.isConnected || nav.classList.contains("hidden")) return;
      nav.querySelector(":scope > div:first-child > button")?.click();
    }, 0);
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}
