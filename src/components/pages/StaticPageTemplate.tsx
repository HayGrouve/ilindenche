import * as React from "react";
import Link from "next/link";
import {
  CalendarCheckIcon,
  CaretRightIcon,
  HouseIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import { MarkdownProse } from "./MarkdownProse";
import { formatBgShortDate } from "./format-bg";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface StaticPageTemplateProps {
  title: string;
  subtitle?: string;
  sectionLabel: string;
  breadcrumbs: readonly BreadcrumbItem[];
  updatedAt?: string;
  markdownBody?: string;
  topCallout?: React.ReactNode;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}

export function StaticPageTemplate({
  title,
  subtitle,
  sectionLabel,
  breadcrumbs,
  updatedAt,
  markdownBody,
  topCallout,
  aside,
  children,
}: StaticPageTemplateProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Breadcrumb trail */}
      <nav aria-label="Навигационна пътека" className="mb-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xs transition-colors hover:text-[var(--brand)] hover:underline"
            >
              <HouseIcon weight="bold" className="size-3.5" aria-hidden="true" />
              <span>Начало</span>
            </Link>
          </li>
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <li
                key={`${crumb.label}-${index}`}
                className="inline-flex items-center gap-1.5"
              >
                <CaretRightIcon
                  weight="bold"
                  className="size-3 text-muted-foreground/70"
                  aria-hidden="true"
                />
                {crumb.href && !isLast ? (
                  <Link
                    href={crumb.href}
                    className="rounded-xs transition-colors hover:text-[var(--brand)] hover:underline"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={isLast ? "font-semibold text-foreground" : undefined}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main layout */}
      <div
        className={
          aside
            ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
            : "mx-auto max-w-4xl"
        }
      >
        <article
          className={
            aside
              ? "card-dvor p-6 shadow-xs sm:p-9 lg:col-span-8"
              : "card-dvor p-6 shadow-xs sm:p-9"
          }
        >
          <header className="mb-6 border-b border-border pb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Badge
                variant="secondary"
                className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--brand)]"
              >
                {sectionLabel}
              </Badge>
              {updatedAt ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums">
                  <CalendarCheckIcon
                    weight="bold"
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Обновено: {formatBgShortDate(updatedAt)}
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
                {subtitle}
              </p>
            ) : null}
          </header>

          {topCallout ? <div className="mb-6">{topCallout}</div> : null}

          {markdownBody ? <MarkdownProse content={markdownBody} /> : null}

          {children ? <div className={markdownBody ? "mt-8" : undefined}>{children}</div> : null}
        </article>

        {aside ? (
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
