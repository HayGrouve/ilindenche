import * as React from "react";
import type { BreadcrumbItem } from "@/components/editorial/Breadcrumbs";
import { MarkdownProse } from "./MarkdownProse";
import { formatBgShortDate } from "./format-bg";
import { PAGE_CONTAINER, PageHeader } from "./page-parts";

export type { BreadcrumbItem };

export interface StaticPageTemplateProps {
  title: string;
  subtitle?: string;
  /** Kept for callers; the section is already named in the breadcrumbs. */
  sectionLabel?: string;
  breadcrumbs: readonly BreadcrumbItem[];
  updatedAt?: string;
  markdownBody?: string;
  topCallout?: React.ReactNode;
  aside?: React.ReactNode;
  /** Lets `children` use the full content width instead of the text measure. */
  wide?: boolean;
  children?: React.ReactNode;
}

/**
 * Static page: the header sits directly on the page, the body is prose at a
 * readable measure and an optional side panel holds plain blocks
 * (`SidePanel` from page-parts) in a second column from `lg`.
 */
export function StaticPageTemplate({
  title,
  subtitle,
  breadcrumbs,
  updatedAt,
  markdownBody,
  topCallout,
  aside,
  wide = false,
  children,
}: StaticPageTemplateProps) {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={title}
        lead={subtitle}
        meta={updatedAt ? `Обновено: ${formatBgShortDate(updatedAt)}` : null}
      />

      <div
        className={
          aside
            ? "mt-10 grid grid-cols-1 items-start gap-x-16 gap-y-14 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_18rem]"
            : "mt-10 lg:mt-14"
        }
      >
        <article className={aside || wide ? "min-w-0" : "min-w-0 max-w-3xl"}>
          {topCallout ? <div className="mb-10">{topCallout}</div> : null}

          {markdownBody ? <MarkdownProse content={markdownBody} /> : null}

          {children ? (
            <div className={markdownBody ? "mt-12" : undefined}>{children}</div>
          ) : null}
        </article>

        {aside ? (
          <aside className="flex flex-col gap-10 lg:sticky lg:top-28">
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
