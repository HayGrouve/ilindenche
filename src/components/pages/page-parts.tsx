import * as React from "react";
import Link from "next/link";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/editorial/Breadcrumbs";
import { cn } from "@/lib/utils";

/** Shared container for page content and for the inside of a full-bleed band. */
export const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-5 lg:px-8";

/** Vertical padding of a full-bleed band (homepage and inner pages alike). */
export const BAND_PADDING = "py-16 lg:py-24";

/** The last band of a page when it sits on page mint: top padding only,
    because <main> owns the gap above the footer. */
export const BAND_PADDING_TOP = "pt-16 lg:pt-24";

/** Space between the page header and the page body. */
export const PAGE_BODY_GAP = "mt-10 lg:mt-14";

/** Link inside running prose (markdown and editorial bodies): the padding-free
    text link; long URLs used as link text may break anywhere. */
export const PROSE_LINK = "link-inline [overflow-wrap:anywhere]";

/** dt label in a facts list (address, working hours, phone…). */
export const FACT_TERM = "type-meta text-muted-foreground sm:pt-0.5";

/** Two-column facts list: label column + value column from `sm`. */
export const FACT_LIST =
  "grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr] sm:gap-y-3 [&>dd]:min-w-0 [&>dd+dt]:mt-3 sm:[&>dd+dt]:mt-0";

/** Facts list inside a half-width column: stacked again between `md` and
    `lg`, where the column is too narrow for a label column. */
export const FACT_LIST_HALF = `${FACT_LIST} md:grid-cols-1 md:gap-y-1 md:[&>dd+dt]:mt-3 lg:grid-cols-[9rem_1fr] lg:gap-y-3 lg:[&>dd+dt]:mt-0`;

/** tel: / mailto: text link: bold, underlined, optional leading icon. The
    target is 44px tall; the negative margin keeps the row at one text line. */
export const CONTACT_LINK =
  "-my-2 inline-flex min-h-11 max-w-full items-center gap-2 rounded-md font-bold text-brand tabular-nums underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-brand-deep";

export function NewWindowNote() {
  return <span className="sr-only"> (отваря се в нов прозорец)</span>;
}

export interface PageHeaderProps {
  /** Trail after „Начало“ (which is always prepended). */
  breadcrumbs: readonly BreadcrumbItem[];
  title: React.ReactNode;
  /** The fact that dates the page, right under the title: the date of an
      event or album, the week of the menu. */
  dateline?: React.ReactNode;
  lead?: React.ReactNode;
  /** One quiet meta line under the intro (e.g. „Обновено: …“). */
  meta?: React.ReactNode;
  /** Anything else that belongs to the header: one link, the page actions. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The page header of every inner page. It sits directly on the page:
 * breadcrumbs, h1, an optional dateline, one intro, an optional meta line.
 */
export function PageHeader({
  breadcrumbs,
  title,
  dateline,
  lead,
  meta,
  children,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("pt-6 lg:pt-10", className)}>
      <Breadcrumbs items={[{ label: "Начало", href: "/" }, ...breadcrumbs]} />
      <h1 className="type-h1 font-extrabold text-foreground">{title}</h1>
      {dateline ? (
        <p className="mt-4 type-lead font-semibold text-foreground tabular-nums">
          {dateline}
        </p>
      ) : null}
      {lead ? (
        <p
          className={cn(
            "max-w-[65ch] type-lead text-foreground",
            dateline ? "mt-3" : "mt-5"
          )}
        >
          {lead}
        </p>
      ) : null}
      {meta ? (
        <p className="mt-4 type-meta text-muted-foreground tabular-nums">
          {meta}
        </p>
      ) : null}
      {children}
    </header>
  );
}

export interface SidePanelProps {
  title: string;
  /** Renders a <nav> with this label instead of a plain <section>. */
  navLabel?: string;
  children: React.ReactNode;
}

/** Side panel block: a 2px ink rule, a heading and plain content. */
export function SidePanel({ title, navLabel, children }: SidePanelProps) {
  const Tag = navLabel ? "nav" : "div";
  return (
    <Tag
      aria-label={navLabel}
      className="border-t-2 border-foreground pt-4"
    >
      <h2 className="type-lead font-bold text-foreground">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </Tag>
  );
}

export interface SideLinkItem {
  label: string;
  href: string;
}

/** Plain list of internal text links for a side panel. */
export function SideLinks({ items }: { items: readonly SideLinkItem[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="link-text">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export interface CalloutProps {
  title?: React.ReactNode;
  children?: React.ReactNode;
  /** One action (a button or a link) shown beside the text from `sm`. */
  action?: React.ReactNode;
  className?: string;
}

/** Quiet highlighted note: a solid strong-mint 6px block, no icon. */
export function Callout({ title, children, action, className }: CalloutProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-md bg-mint-strong p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6",
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {title ? (
          <p className="type-lead font-bold text-foreground">{title}</p>
        ) : null}
        {children}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
