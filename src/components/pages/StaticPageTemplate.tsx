import * as React from "react";
import type { BreadcrumbItem } from "@/components/editorial/Breadcrumbs";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import { Reveal } from "@/components/home/Reveal";
import type { MediaPhoto } from "@/lib/types";
import { MarkdownProse } from "./MarkdownProse";
import { formatBgShortDate } from "./format-bg";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "./page-parts";

export type { BreadcrumbItem };

export interface StaticPageTemplateProps {
  title: string;
  subtitle?: string;
  breadcrumbs: readonly BreadcrumbItem[];
  updatedAt?: string;
  markdownBody?: string;
  /** The page's „Снимки“ from the CMS, shown under the text. */
  photos?: readonly MediaPhoto[];
  topCallout?: React.ReactNode;
  aside?: React.ReactNode;
  /** Lets `children` use the full content width instead of the text measure. */
  wide?: boolean;
  children?: React.ReactNode;
}

/**
 * Static page: the header sits on a sunlit honey band flush below the navbar,
 * the body is prose at a readable measure and an optional side panel holds
 * warm courtyard cards (`SidePanel` from page-parts) in a second column from `lg`.
 */
export function StaticPageTemplate({
  title,
  subtitle,
  breadcrumbs,
  updatedAt,
  markdownBody,
  photos = [],
  topCallout,
  aside,
  wide = false,
  children,
}: StaticPageTemplateProps) {
  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={breadcrumbs}
          title={title}
          lead={subtitle}
          meta={updatedAt ? `Обновено: ${formatBgShortDate(updatedAt)}` : null}
        />
      </InnerPageBand>

      <div className={PAGE_CONTAINER}>
        <Reveal
          className={
            aside
              ? `${PAGE_BODY_GAP} grid grid-cols-1 items-start gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_19rem]`
              : PAGE_BODY_GAP
          }
        >
          <article
            className={
              aside || wide
                ? "reveal-item min-w-0"
                : "reveal-item min-w-0 max-w-3xl"
            }
          >
            {topCallout ? (
              <div className="mb-10 empty:hidden">{topCallout}</div>
            ) : null}

            {markdownBody ? <MarkdownProse content={markdownBody} /> : null}

            {children ? (
              <div className={markdownBody ? "mt-12" : undefined}>{children}</div>
            ) : null}

            {photos.length > 0 ? (
              <div id="snimki" className="mt-14 scroll-mt-28">
                <PhotoGallery
                  photos={photos}
                  fallbackTitle={title}
                  heading="Снимки"
                />
              </div>
            ) : null}
          </article>

          {aside ? (
            <aside
              className="reveal-item flex flex-col gap-6 lg:sticky lg:top-28"
              style={{ "--reveal-i": 1 } as React.CSSProperties}
            >
              {aside}
            </aside>
          ) : null}
        </Reveal>
      </div>
    </div>
  );
}
