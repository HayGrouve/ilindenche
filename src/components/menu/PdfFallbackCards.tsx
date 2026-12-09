"use client";

import * as React from "react";
import {
  ArrowSquareOutIcon,
  BreadIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  FilePdfIcon,
  InfoIcon,
  PhoneIcon,
} from "@phosphor-icons/react";
import type { AgeUnit, SiteSettings, WeeklyMenu } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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
 * WCAG AA download cards for Детска градина and Ясла with zero broken UI.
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
      <section
        aria-label="Седмично меню"
        className="card-dvor flex flex-col gap-4 p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-start gap-3">
          <span className="inline-grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
            <InfoIcon weight="bold" className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-foreground sm:text-xl">
              Седмичното меню за {weekLabel} се подготвя
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Все още не са публикувани ястия или PDF документ за избраната седмица.
              При въпроси относно храненето или алергени можете да се свържете с
              нашия екип.
            </p>
          </div>
        </div>

        {siteSettings ? (
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={`tel:${siteSettings.building1.phone.replace(/\s+/g, "")}`}
              className="btn-pill-outline text-sm"
            >
              <PhoneIcon weight="bold" className="size-4" aria-hidden="true" />
              {siteSettings.building1.phone}
            </a>
            <a
              href={`mailto:${siteSettings.email}`}
              className="btn-pill-outline text-sm"
            >
              <EnvelopeSimpleIcon
                weight="bold"
                className="size-4"
                aria-hidden="true"
              />
              {siteSettings.email}
            </a>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="pdf-fallback-heading"
      className="flex flex-col gap-4"
    >
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-white px-5 py-4">
        <span className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[var(--brand)]">
          <FilePdfIcon weight="bold" className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2
            id="pdf-fallback-heading"
            className="text-base font-bold text-foreground sm:text-lg"
          >
            Менюто за {weekLabel} е публикувано като PDF документ
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Можете да отворите оригиналния кухненски документ в нов раздел или
            да го изтеглите на Вашето устройство.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {orderedLinks.map((pdf) => {
          const isCurrentUnit = pdf.unit === activeUnit;
          const breadNote =
            pdf.unit === "nursery"
              ? menu.breadNoteNursery
              : menu.breadNoteKindergarten;

          return (
            <article
              key={pdf.unit}
              className={cn(
                "card-dvor flex flex-col justify-between gap-5 p-6 shadow-xs transition-colors",
                isCurrentUnit && "border-2 border-[var(--brand)]"
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "inline-grid size-12 shrink-0 place-items-center rounded-2xl",
                        isCurrentUnit
                          ? "bg-[var(--brand)] text-white"
                          : "bg-secondary text-[var(--brand)]"
                      )}
                    >
                      <FilePdfIcon
                        weight="bold"
                        className="size-6"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h3 className="text-lg font-bold text-foreground">
                        {pdf.label}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Звено {pdf.label} ({pdf.ageRange})
                      </p>
                    </div>
                  </div>

                  {isCurrentUnit ? (
                    <Badge className="rounded-full bg-[var(--brand-accent)] px-2.5 py-0.5 text-xs font-bold text-foreground">
                      Избрано звено
                    </Badge>
                  ) : null}
                </div>

                <p className="text-sm text-muted-foreground">
                  Официално седмично меню за{" "}
                  <strong className="font-semibold text-foreground">
                    {weekLabel}
                  </strong>{" "}
                  (PDF формат).
                </p>

                {breadNote ? (
                  <p className="flex items-start gap-2 rounded-[var(--radius-sm)] bg-[var(--brand-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                    <BreadIcon
                      weight="bold"
                      className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-bold">Хляб:</strong> {breadNote}
                    </span>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={pdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill min-h-11 flex-1 text-sm"
                >
                  <ArrowSquareOutIcon
                    weight="bold"
                    className="size-4"
                    aria-hidden="true"
                  />
                  Отворете PDF
                </a>
                <a
                  href={pdf.url}
                  download={pdf.downloadName}
                  className="btn-pill-outline min-h-11 text-sm"
                >
                  <DownloadSimpleIcon
                    weight="bold"
                    className="size-4"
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
 * Subtle secondary „Оригинален PDF“ links shown alongside the print button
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
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={preferredLink.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-[var(--brand)] hover:bg-secondary"
      >
        <FilePdfIcon
          weight="bold"
          className="size-4 shrink-0 text-[var(--brand)]"
          aria-hidden="true"
        />
        <span>Оригинален PDF ({preferredLink.label})</span>
      </a>

      {otherLink ? (
        <a
          href={otherLink.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-transparent px-3 py-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:bg-secondary hover:text-foreground hover:underline"
        >
          <DownloadSimpleIcon
            weight="bold"
            className="size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>PDF · {otherLink.label}</span>
        </a>
      ) : null}
    </div>
  );
}
