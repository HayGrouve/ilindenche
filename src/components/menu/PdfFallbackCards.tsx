"use client";

import * as React from "react";
import {
  ArrowSquareOutIcon,
  DownloadSimpleIcon,
  FilePdfIcon,
  PhoneIcon,
} from "@phosphor-icons/react";
import type { AgeUnit, SiteSettings, WeeklyMenu } from "@/lib/types";
import {
  formatWeekArchiveLabel,
  getPdfLinksForMenu,
  type MenuPdfLink,
} from "./menu-helpers";

export interface PdfFallbackCardsProps {
  menu: WeeklyMenu;
  activeUnit: AgeUnit;
  siteSettings?: SiteSettings;
}

/**
 * 30-second PDF fallback: rendered automatically when a `WeeklyMenu` has no
 * structured days (`days.length === 0`), so parents still get prominent,
 * WCAG AA download rows for Детска градина and Ясла with zero broken UI.
 */
export function PdfFallbackCards({
  menu,
  activeUnit,
  siteSettings,
}: PdfFallbackCardsProps) {
  const weekLabel = formatWeekArchiveLabel(menu);
  const links = getPdfLinksForMenu(menu);

  // Order so the currently selected Звено appears first when both exist
  const orderedLinks = [...links].sort((a, b) => {
    if (a.unit === activeUnit && b.unit !== activeUnit) return -1;
    if (b.unit === activeUnit && a.unit !== activeUnit) return 1;
    return 0;
  });

  if (orderedLinks.length === 0) {
    return (
      <section aria-label="Седмично меню" className="card-dvor p-6 sm:p-7">
        <h2 className="type-h3 font-bold text-foreground">
          Седмичното меню за {weekLabel} се подготвя
        </h2>
        <p className="mt-2 max-w-[68ch] text-foreground">
          Все още не са публикувани ястия или PDF документ за избраната седмица.
          При въпроси относно храненето или алергени можете да се свържете с
          нашия екип.
        </p>

        {siteSettings ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-8">
            <a
              href={`tel:${siteSettings.building1.phone.replace(/\s+/g, "")}`}
              className="link-text inline-flex items-center gap-2 tabular-nums"
            >
              <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
              {siteSettings.building1.phone}
            </a>
            <a href={`mailto:${siteSettings.email}`} className="link-text">
              {siteSettings.email}
            </a>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section aria-labelledby="pdf-fallback-heading">
      <h2
        id="pdf-fallback-heading"
        className="type-h3 font-bold text-foreground"
      >
        Менюто за {weekLabel} е публикувано като PDF документ
      </h2>
      <p className="mt-2 max-w-[68ch] text-foreground">
        Можете да отворите оригиналния кухненски документ в нов раздел или да
        го изтеглите на Вашето устройство.
      </p>

      {/* One courtyard card, one row per Звено */}
      <div className="card-dvor mt-6 divide-y divide-border px-5 sm:px-7">
        {orderedLinks.map((pdf) => {
          const isCurrentUnit = pdf.unit === activeUnit;
          const breadNote =
            pdf.unit === "nursery"
              ? menu.breadNoteNursery
              : menu.breadNoteKindergarten;

          return (
            <article
              key={pdf.unit}
              className="flex flex-col gap-x-10 gap-y-5 py-6 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex min-w-0 items-start gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-tint-apricot text-ink-apricot"
                >
                  <FilePdfIcon weight="fill" className="size-6" />
                </span>

                <div className="min-w-0">
                  <h3 className="type-h3 font-bold text-foreground">
                    {pdf.label}
                  </h3>
                  <p className="type-meta text-muted-foreground">
                    Звено {pdf.label} ({pdf.ageRange})
                    {isCurrentUnit ? (
                      <span className="font-semibold text-brand">
                        {" "}
                        · Избрано звено
                      </span>
                    ) : null}
                  </p>

                  <p className="mt-2 text-foreground">
                    Официално седмично меню за{" "}
                    <strong className="font-semibold tabular-nums">
                      {weekLabel}
                    </strong>{" "}
                    (PDF формат).
                  </p>

                  {breadNote ? (
                    <p className="mt-1 text-foreground">
                      <strong className="font-bold">Хляб:</strong> {breadNote}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <a
                  href={pdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill"
                >
                  <ArrowSquareOutIcon
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  Отворете PDF
                </a>
                <a
                  href={pdf.url}
                  download={pdf.downloadName}
                  className="btn-pill-outline"
                >
                  <DownloadSimpleIcon
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  Изтеглете
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Secondary „Оригинален PDF“ text links shown alongside the print button
 * when structured days ARE present AND PDFs are also attached.
 */
export function SecondaryPdfLinks({
  links,
  activeUnit,
}: {
  links: readonly MenuPdfLink[];
  activeUnit: AgeUnit;
}) {
  if (links.length === 0) {
    return null;
  }

  const preferredLink =
    links.find((item) => item.unit === activeUnit) ?? links[0];
  const otherLink = links.find((item) => item.unit !== preferredLink.unit);

  return (
    <>
      <a
        href={preferredLink.url}
        target="_blank"
        rel="noopener noreferrer"
        className="link-text inline-flex items-center gap-1.5"
      >
        <FilePdfIcon className="size-5 shrink-0" aria-hidden="true" />
        <span>Оригинален PDF ({preferredLink.label})</span>
      </a>

      {otherLink ? (
        <a
          href={otherLink.url}
          target="_blank"
          rel="noopener noreferrer"
          className="link-text inline-flex items-center gap-1.5"
        >
          <FilePdfIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>PDF · {otherLink.label}</span>
        </a>
      ) : null}
    </>
  );
}
