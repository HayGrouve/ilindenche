import * as React from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr";
import {
  joinParagraphLines,
  readListItems,
  renderInlineMarkdown,
} from "@/components/shared/inline-markdown";
import { cn } from "@/lib/utils";
import { PROSE_LINK } from "./page-parts";

type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "blockquote"; lines: string[] }
  | { type: "hr" };

function splitTableRow(line: string): string[] {
  // `\|` is a literal bar inside a cell, not a border.
  const trimmed = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|") || !trimmed.includes("-")) {
    return false;
  }
  const cells = splitTableRow(trimmed);
  return (
    cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell))
  );
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index];
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^#{1,6}\s+/.test(trimmed)) return true;
  if (/^([-*_])\1{2,}$/.test(trimmed)) return true;
  if (/^>\s?/.test(trimmed)) return true;
  if (/^[-*+]\s+/.test(trimmed)) return true;
  if (/^\d+\.\s+/.test(trimmed)) return true;
  if (
    trimmed.includes("|") &&
    index + 1 < lines.length &&
    isTableSeparator(lines[index + 1])
  ) {
    return true;
  }
  return false;
}

function parseMarkdownBlocks(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes("|")) {
          break;
        }
        rows.push(splitTableRow(rowLine));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const { items, next } = readListItems(lines, i, /^[-*+]\s+/);
      blocks.push({ type: "list", ordered: false, items });
      i = next;
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const { items, next } = readListItems(lines, i, /^\d+\.\s+/);
      blocks.push({ type: "list", ordered: true, items });
      i = next;
      continue;
    }

    // Paragraph (hard line breaks are kept)
    const paraLines: string[] = [rawLine];
    i += 1;
    while (i < lines.length && !isBlockStart(lines, i)) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: joinParagraphLines(paraLines) });
  }

  return blocks;
}

/** Readable measure for running text; tables may use the full column. */
const MEASURE = "max-w-[68ch]";


/** The icon never wraps away from the last word of the label. */
function renderExternalLabel(label: string): React.ReactNode {
  const lastSpace = label.lastIndexOf(" ");
  const labelHead = label.slice(0, lastSpace + 1);
  const labelTail = label.slice(lastSpace + 1);
  return (
    <>
      {labelHead}
      <span className={labelTail.length <= 24 ? "whitespace-nowrap" : undefined}>
        {labelTail}
        <ArrowSquareOutIcon
          className="ml-1 inline size-4 align-text-bottom"
          aria-hidden="true"
        />
      </span>
    </>
  );
}

function renderCode(code: string, key: string): React.ReactNode {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(code)) {
    return (
      <a key={key} href={`mailto:${code}`} className={PROSE_LINK}>
        {code}
      </a>
    );
  }
  if (/^\+359[\d\s-]+$/.test(code)) {
    return (
      <a
        key={key}
        href={`tel:${code.replace(/[^\d+]/g, "")}`}
        className={`${PROSE_LINK} whitespace-nowrap tabular-nums`}
      >
        {code}
      </a>
    );
  }
  // Identifiers and domains (ЕИК, kg.sofia.bg): same face, a step bolder.
  return (
    <code key={key} className="font-sans font-semibold tabular-nums">
      {code}
    </code>
  );
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  return renderInlineMarkdown(text, keyPrefix, {
    renderExternalLabel,
    renderCode,
  });
}

export interface MarkdownProseProps {
  content: string;
  /**
   * Lowest heading level rendered inside the prose block.
   * Defaults to `2` (`<h2>`) so content files using `###` never skip
   * heading levels after the page `<h1>` (WCAG 2.1 AA heading-order).
   */
  baseHeadingLevel?: 2 | 3;
  className?: string;
}

export function MarkdownProse({
  content,
  baseHeadingLevel = 2,
  className,
}: MarkdownProseProps) {
  const blocks = parseMarkdownBlocks(content);

  // Normalize markdown heading levels so the highest heading in the document
  // always maps cleanly to `baseHeadingLevel` without skipping levels.
  const headingLevels = blocks
    .filter((b): b is Extract<MarkdownBlock, { type: "heading" }> => b.type === "heading")
    .map((b) => b.level);
  const minHeadingLevel =
    headingLevels.length > 0 ? Math.min(...headingLevels) : baseHeadingLevel;

  return (
    <div className={cn("space-y-5 text-foreground", className)}>
      {blocks.map((block, index) => {
        const key = `md-${index}`;

        if (block.type === "heading") {
          const normalized = Math.min(
            6,
            Math.max(
              baseHeadingLevel,
              baseHeadingLevel + (block.level - minHeadingLevel)
            )
          );

          if (normalized === 2) {
            return (
              <h2
                key={key}
                className={cn("section-heading pt-8 first:pt-0", MEASURE)}
              >
                {renderInline(block.text, key)}
              </h2>
            );
          }

          if (normalized === 3) {
            return (
              <h3
                key={key}
                className={cn(
                  "pt-4 type-h3 font-bold text-foreground first:pt-0",
                  MEASURE
                )}
              >
                {renderInline(block.text, key)}
              </h3>
            );
          }

          return (
            <h4
              key={key}
              className={cn(
                "pt-2 type-lead font-bold text-foreground first:pt-0",
                MEASURE
              )}
            >
              {renderInline(block.text, key)}
            </h4>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p key={key} className={MEASURE}>
              {renderInline(block.text, key)}
            </p>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={key}
              className={cn(
                "space-y-2.5 pl-6",
                MEASURE,
                block.ordered
                  ? "list-decimal marker:font-bold marker:text-brand marker:tabular-nums"
                  : "list-disc marker:text-brand"
              )}
            >
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-item-${itemIdx}`} className="pl-1.5">
                  {renderInline(item, `${key}-item-${itemIdx}`)}
                </li>
              ))}
            </ListTag>
          );
        }

        if (block.type === "table") {
          return (
            <div key={key} className="card-dvor my-2 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-band-warm">
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={`${key}-th-${hIdx}`}
                          scope="col"
                          className="px-4 py-3.5 type-meta font-bold text-foreground"
                        >
                          {renderInline(header, `${key}-th-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-tr-${rIdx}`}>
                        {block.headers.map((_, cIdx) => (
                          <td
                            key={`${key}-td-${rIdx}-${cIdx}`}
                            className={cn(
                              "px-4 py-3.5 align-top",
                              cIdx === 0 && "tabular-nums whitespace-nowrap"
                            )}
                          >
                            {renderInline(row[cIdx] ?? "", `${key}-td-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.type === "blockquote") {
          return (
            <blockquote
              key={key}
              className={cn(
                "space-y-2 rounded-2xl border-l-4 border-brand-accent bg-band-warm px-5 py-4",
                MEASURE
              )}
            >
              {block.lines.map((line, lIdx) => (
                <p key={`${key}-q-${lIdx}`}>
                  {renderInline(line, `${key}-q-${lIdx}`)}
                </p>
              ))}
            </blockquote>
          );
        }

        return <hr key={key} className="my-8 border-border" />;
      })}
    </div>
  );
}
