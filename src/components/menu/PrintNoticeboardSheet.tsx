"use client";

import * as React from "react";
import {
  AGE_UNIT_LABELS,
  ALLERGEN_KEYS,
  ALLERGEN_LABELS,
  type SiteSettings,
} from "@/lib/types";
import type {
  ResolvedBreakfastSlot,
  ResolvedMealSlot,
  ResolvedWeeklyMenu,
} from "@/lib/menu-parser";

export interface PrintNoticeboardSheetProps {
  resolvedMenu: ResolvedWeeklyMenu;
  siteSettings: SiteSettings;
}

const PRINT_PAGE_STYLES = `
@page {
  size: A4 landscape;
  margin: 10mm;
}
@media print {
  html,
  body {
    background: #ffffff !important;
    color: #111111 !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body > .skip-link,
  body > [aria-label="Извънредно съобщение"],
  body > header,
  body > footer {
    display: none !important;
  }
  main#main-content {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
    max-width: none !important;
  }
  .menu-print-sheet {
    display: block !important;
    width: 100% !important;
    color: #111111 !important;
    background: #ffffff !important;
    font-family: Arial, "Liberation Sans", "Noto Sans", sans-serif !important;
    font-size: 9.5pt !important;
    line-height: 1.3 !important;
  }
  .menu-print-sheet table {
    width: 100% !important;
    border-collapse: collapse !important;
    table-layout: fixed !important;
    page-break-inside: avoid !important;
  }
  .menu-print-sheet th,
  .menu-print-sheet td {
    border: 1px solid #222222 !important;
    padding: 4.5pt 5pt !important;
    vertical-align: top !important;
    text-align: left !important;
    word-break: break-word !important;
  }
  .menu-print-sheet thead th {
    background: #eaeaea !important;
    color: #111111 !important;
    font-weight: 700 !important;
    text-align: center !important;
    font-size: 8.5pt !important;
    text-transform: uppercase !important;
  }
  .menu-print-sheet tbody th {
    background: #f7f7f7 !important;
    font-weight: 700 !important;
    width: 11% !important;
  }
  .menu-print-signatures {
    page-break-inside: avoid !important;
  }
}
`;

function PrintMealContent({
  slot,
  snack10,
}: {
  slot: ResolvedMealSlot | ResolvedBreakfastSlot;
  snack10?: string;
}) {
  return (
    <div>
      <div>{slot.text || "—"}</div>
      {snack10 ? (
        <div className="mt-1">
          <strong>10 ч.:</strong> {snack10}
        </div>
      ) : null}
      {slot.allergens.length > 0 ? (
        <div className="mt-1 text-[8pt] text-[#333333]">
          /{slot.allergens.map((key) => ALLERGEN_LABELS[key]).join(", ")}/
        </div>
      ) : null}
    </div>
  );
}

/**
 * 1-page landscape institutional noticeboard sheet rendered only on `@media print`.
 * Hides site chrome cleanly and prints the kindergarten title, week range, Звено,
 * all 5 days × meals + allergens, bread note, and 4 official signature lines.
 */
export function PrintNoticeboardSheet({
  resolvedMenu,
  siteSettings,
}: PrintNoticeboardSheetProps) {
  if (!resolvedMenu.hasStructuredMeals) {
    return null;
  }

  const unitLabel = AGE_UNIT_LABELS[resolvedMenu.unit];
  const ageRange = resolvedMenu.unit === "nursery" ? "1–3 г." : "3–7 г.";

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PRINT_PAGE_STYLES }} />
      <section
        aria-hidden="true"
        className="menu-print-sheet hidden print:block"
      >
        <div className="mb-3 flex items-start justify-between gap-4 border-b border-[#222222] pb-2">
          <div className="text-[9pt] leading-snug">
            <div className="font-bold">{siteSettings.kindergartenName}</div>
            <div>{siteSettings.municipality}</div>
          </div>

          <div className="text-center">
            <div className="text-[14pt] font-bold tracking-wide uppercase">
              Седмично меню
            </div>
            <div className="mt-0.5 text-[10pt] font-semibold">
              {resolvedMenu.weekLabel} · Звено: {unitLabel} ({ageRange})
            </div>
          </div>

          <div className="text-right text-[9pt] leading-snug">
            <div className="font-semibold">Утвърждавам:</div>
            <div className="mt-1">Директор: ………………………</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th scope="col" className="w-[11%]">
                Ден
              </th>
              <th scope="col" className="w-[23%]">
                Закуска и 10 ч.
              </th>
              <th scope="col" className="w-[16%]">
                Обяд I
              </th>
              <th scope="col" className="w-[21%]">
                Обяд II
              </th>
              <th scope="col" className="w-[10%]">
                Обяд III
              </th>
              <th scope="col" className="w-[19%]">
                Следобедна закуска
              </th>
            </tr>
          </thead>
          <tbody>
            {resolvedMenu.days.map((day) => (
              <tr key={day.dayKey}>
                <th scope="row">
                  <div>{day.dayLabel}</div>
                  <div className="font-normal tabular-nums">{day.date}</div>
                </th>
                <td>
                  <PrintMealContent
                    slot={day.breakfast}
                    snack10={day.breakfast.snack10}
                  />
                </td>
                <td>
                  <PrintMealContent slot={day.lunchFirst} />
                </td>
                <td>
                  <PrintMealContent slot={day.lunchSecond} />
                </td>
                <td>
                  <PrintMealContent slot={day.lunchThird} />
                </td>
                <td>
                  <PrintMealContent slot={day.afternoonSnack} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[9pt]">
          {resolvedMenu.breadNote ? (
            <div>
              <strong>Хляб:</strong> {resolvedMenu.breadNote}
            </div>
          ) : null}
          <div className="text-[8pt] text-[#333333]">
            <strong>Алергени:</strong>{" "}
            {ALLERGEN_KEYS.map((key) => ALLERGEN_LABELS[key]).join(", ")}
          </div>
        </div>

        <div className="menu-print-signatures mt-8 grid grid-cols-4 gap-8">
          <div className="border-t border-[#111111] pt-1 text-center text-[9pt]">
            Мед. сестра
          </div>
          <div className="border-t border-[#111111] pt-1 text-center text-[9pt]">
            Готвач
          </div>
          <div className="border-t border-[#111111] pt-1 text-center text-[9pt]">
            Домакин
          </div>
          <div className="border-t border-[#111111] pt-1 text-center text-[9pt]">
            Директор
          </div>
        </div>
      </section>
    </>
  );
}
