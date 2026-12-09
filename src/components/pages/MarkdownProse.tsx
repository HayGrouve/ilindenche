import * as React from "react";
import Link from "next/link";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr";
import { classifySafeHref } from "@/components/shared/url-safety";
import { cn } from "@/lib/utils";

type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; lines: string[] }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "blockquote"; lines: string[] }
  | { type: "hr" };

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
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
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Paragraph (preserve trailing-space hard line breaks)
    const paraLines: string[] = [rawLine];
    i += 1;
    while (i < lines.length && !isBlockStart(lines, i)) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", lines: paraLines });
  }

  return blocks;
}

const INLINE_TOKEN_SOURCE =
  String.raw`\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|` +
  "`([^`]+)`" +
  String.raw`|\*([^*]+)\*`;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;

  const tokenRe = new RegExp(INLINE_TOKEN_SOURCE, "g");
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${tokenIndex}`;
    tokenIndex += 1;

    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1];
      const classified = classifySafeHref(match[2]);

      if (classified.kind === "external") {
        nodes.push(
          <a
            key={key}
            href={classified.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-baseline gap-1 font-semibold text-[var(--brand)] underline decoration-[var(--brand)]/45 underline-offset-4 transition-colors hover:text-[#145033] hover:decoration-[var(--brand)]"
          >
            <span>{label}</span>
            <ArrowSquareOutIcon
              weight="bold"
              className="inline size-3.5 shrink-0 translate-y-0.5"
              aria-hidden="true"
            />
            <span className="sr-only"> (отваря се в нов прозорец)</span>
          </a>
        );
      } else if (classified.kind === "contact" || classified.kind === "hash") {
        nodes.push(
          <a
            key={key}
            href={classified.href}
            className="font-semibold text-[var(--brand)] underline decoration-[var(--brand)]/45 underline-offset-4 transition-colors hover:text-[#145033] hover:decoration-[var(--brand)]"
          >
            {label}
          </a>
        );
      } else if (classified.kind === "internal") {
        nodes.push(
          <Link
            key={key}
            href={classified.href}
            className="font-semibold text-[var(--brand)] underline decoration-[var(--brand)]/45 underline-offset-4 transition-colors hover:text-[#145033] hover:decoration-[var(--brand)]"
          >
            {label}
          </Link>
        );
      } else {
        nodes.push(<span key={key}>{label}</span>);
      }
    } else if (match[3] !== undefined) {
      nodes.push(
        <strong key={key} className="font-bold text-foreground">
          {renderInline(match[3], `${key}-b`)}
        </strong>
      );
    } else if (match[4] !== undefined) {
      const codeText = match[4];
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(codeText);
      const isPhone = /^\+359[\d\s-]+$/.test(codeText);

      if (isEmail) {
        nodes.push(
          <a
            key={key}
            href={`mailto:${codeText}`}
            className="rounded-md bg-secondary px-1.5 py-0.5 font-semibold text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-2 transition-colors hover:bg-[var(--brand)] hover:text-white"
          >
            {codeText}
          </a>
        );
      } else if (isPhone) {
        nodes.push(
          <a
            key={key}
            href={`tel:${codeText.replace(/[^\d+]/g, "")}`}
            className="rounded-md bg-secondary px-1.5 py-0.5 font-semibold text-[var(--brand)] tabular-nums underline decoration-[var(--brand)]/40 underline-offset-2 transition-colors hover:bg-[var(--brand)] hover:text-white"
          >
            {codeText}
          </a>
        );
      } else {
        nodes.push(
          <code
            key={key}
            className="rounded-md bg-secondary px-1.5 py-0.5 text-[0.92em] font-semibold text-foreground"
          >
            {codeText}
          </code>
        );
      }
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(match[5], `${key}-i`)}
        </em>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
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
    <div className={cn("space-y-5 text-[1.03125rem] leading-7 text-foreground/90", className)}>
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
                className="pt-4 text-xl leading-snug font-bold tracking-tight text-foreground first:pt-0 sm:text-2xl"
              >
                {renderInline(block.text, key)}
              </h2>
            );
          }

          if (normalized === 3) {
            return (
              <h3
                key={key}
                className="pt-3 text-lg leading-snug font-bold text-foreground first:pt-0"
              >
                {renderInline(block.text, key)}
              </h3>
            );
          }

          return (
            <h4
              key={key}
              className="pt-2 text-base leading-snug font-bold text-foreground first:pt-0"
            >
              {renderInline(block.text, key)}
            </h4>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p key={key} className="leading-7 text-foreground/90">
              {block.lines.map((line, lineIdx) => {
                const hasHardBreak = /\s{2}$/.test(line);
                const cleanLine = line.trim();
                const isLast = lineIdx === block.lines.length - 1;
                return (
                  <React.Fragment key={`${key}-l-${lineIdx}`}>
                    {renderInline(cleanLine, `${key}-l-${lineIdx}`)}
                    {!isLast ? (hasHardBreak ? <br /> : " ") : null}
                  </React.Fragment>
                );
              })}
            </p>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={key}
              className={cn(
                "space-y-2.5 pl-6 text-foreground/90",
                block.ordered
                  ? "list-decimal marker:font-bold marker:text-[var(--brand)]"
                  : "list-disc marker:text-[var(--brand)]"
              )}
            >
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-item-${itemIdx}`} className="pl-1 leading-7">
                  {renderInline(item, `${key}-item-${itemIdx}`)}
                </li>
              ))}
            </ListTag>
          );
        }

        if (block.type === "table") {
          return (
            <div
              key={key}
              className="my-4 overflow-x-auto rounded-[var(--radius-sm)] border border-border bg-white"
            >
              <table className="w-full min-w-[440px] border-collapse text-left text-sm sm:text-[0.9375rem]">
                <thead>
                  <tr className="border-b border-border bg-[var(--brand-soft)]">
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={`${key}-th-${hIdx}`}
                        scope="col"
                        className="px-4 py-3 font-bold text-foreground"
                      >
                        {renderInline(header, `${key}-th-${hIdx}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={`${key}-tr-${rIdx}`}
                      className={
                        rIdx % 2 === 1 ? "bg-[var(--brand-soft)]/45" : "bg-white"
                      }
                    >
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={`${key}-td-${rIdx}-${cIdx}`}
                          className={cn(
                            "px-4 py-3 align-top leading-relaxed text-foreground/90",
                            cIdx === 0 && "whitespace-nowrap tabular-nums"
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
          );
        }

        if (block.type === "blockquote") {
          return (
            <blockquote
              key={key}
              className="rounded-r-[var(--radius-sm)] border-l-4 border-[var(--brand)] bg-[var(--brand-soft)] px-4 py-3 text-foreground/90"
            >
              {block.lines.map((line, lIdx) => (
                <p key={`${key}-q-${lIdx}`} className="leading-7">
                  {renderInline(line, `${key}-q-${lIdx}`)}
                </p>
              ))}
            </blockquote>
          );
        }

        return <hr key={key} className="my-6 border-border" />;
      })}
    </div>
  );
}
