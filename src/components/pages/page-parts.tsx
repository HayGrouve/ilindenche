import * as React from "react";
import Link from "next/link";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/editorial/Breadcrumbs";
import { cn } from "@/lib/utils";

/** Shared container for page content and for the inside of a full-bleed band. */
export const PAGE_CONTAINER = "mx-auto w-full max-w-6xl px-5 lg:px-8";

/** dt label in a facts list (address, working hours, phone…). */
export const FACT_TERM = "type-meta text-muted-foreground sm:pt-0.5";

/** Two-column facts list: label column + value column from `sm`. */
export const FACT_LIST =
  "grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr] sm:gap-y-3 [&>dd]:min-w-0 [&>dd+dt]:mt-3 sm:[&>dd+dt]:mt-0";

/** Facts list inside a half-width column: stacked again between `md` and
    `lg`, where the column is too narrow for a label column. */
export const FACT_LIST_HALF = `${FACT_LIST} md:grid-cols-1 md:gap-y-1 md:[&>dd+dt]:mt-3 lg:grid-cols-[9rem_1fr] lg:gap-y-3 lg:[&>dd+dt]:mt-0`;

/** tel: / mailto: text link: bold, underlined, optional leading icon. */
export const CONTACT_LINK =
  "inline-flex max-w-full items-center gap-2 rounded-sm py-1 font-bold text-primary tabular-nums underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-brand-deep";

export function NewWindowNote() {
  return <span className="sr-only"> (отваря се в нов прозорец)</span>;
}

export interface PageHeaderProps {
  /** Trail after „Начало“ (which is always prepended). */
  breadcrumbs: readonly BreadcrumbItem[];
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** One quiet meta line under the intro (e.g. „Обновено: …“). */
  meta?: React.ReactNode;
  className?: string;
}

/** Page header that sits directly on the page: breadcrumbs, h1, one intro. */
export function PageHeader({
  breadcrumbs,
  title,
  lead,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("pt-6 lg:pt-10", className)}>
      <Breadcrumbs items={[{ label: "Начало", href: "/" }, ...breadcrumbs]} />
      <h1 className="type-h1 font-extrabold text-foreground">{title}</h1>
      {lead ? (
        <p className="mt-5 max-w-[65ch] type-lead text-foreground">{lead}</p>
      ) : null}
      {meta ? (
        <p className="mt-4 type-meta text-muted-foreground tabular-nums">
          {meta}
        </p>
      ) : null}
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
        "flex flex-col gap-5 rounded-md bg-[var(--mint-strong)] p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6",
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
