import * as React from "react";
import Link from "next/link";
import { LeafIcon } from "@phosphor-icons/react/dist/ssr";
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

/** One `<div>` group of a `<dl>` with an icon disc (`size-11`) on its left.
    A group may hold only dt and dd, so the disc goes inside the dt with
    `DL_ICON`: out of the flow, in the left padding of the group. */
export const DL_ICON_GROUP = "min-h-11 pl-15";
export const DL_ICON = "absolute -ml-15";

/** tel: / mailto: text link: bold, underlined, optional leading icon. The
    target is 44px tall; the negative margin keeps the row at one text line. */
export const CONTACT_LINK =
  "-my-2 inline-flex min-h-11 max-w-full items-center gap-2 rounded-md font-bold text-brand tabular-nums underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-brand-deep";

export function NewWindowNote() {
  return <span className="sr-only"> (отваря се в нов прозорец)</span>;
}

export interface InnerPageBandProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Full-bleed sunlit header band for inner pages. Sits flush under the sticky
 * header in soft honey (`--band-warm`) with a quiet linden-leaf silhouette.
 */
export function InnerPageBand({ children, className }: InnerPageBandProps) {
  return (
    <div
      className={cn(
        "relative overflow-x-clip border-b border-border/80 bg-band-warm",
        className
      )}
    >
      <div className={`${PAGE_CONTAINER} relative pb-10 lg:pb-12`}>
        <LeafIcon
          weight="fill"
          aria-hidden="true"
          className="pointer-events-none absolute right-6 -bottom-7 hidden size-36 rotate-12 text-brand/[0.06] select-none lg:block"
        />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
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
        <p className="mt-4 inline-flex flex-wrap items-center rounded-pill bg-tint-honey px-3.5 py-1 type-meta font-semibold text-foreground tabular-nums">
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

/** Side panel block: warm elevated courtyard card with heading and content. */
export function SidePanel({ title, navLabel, children }: SidePanelProps) {
  const Tag = navLabel ? "nav" : "div";
  return (
    <Tag aria-label={navLabel} className="card-dvor p-6">
      <h2 className="type-lead font-bold text-foreground">{title}</h2>
      <div className="mt-3.5 space-y-3">{children}</div>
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

/** Highlighted note: a solid leaf-tinted 20px surface card with soft shadow. */
export function Callout({ title, children, action, className }: CalloutProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-2xl border border-border/70 bg-mint-strong p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7",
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
