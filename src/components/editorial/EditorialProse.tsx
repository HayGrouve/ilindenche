import * as React from "react";
import Link from "next/link";
import { classifySafeHref } from "@/components/shared/url-safety";
import { cn } from "@/lib/utils";

export interface AttachedPdfLink {
  label: string;
  href: string;
}

/**
 * Extracts unique PDF links referenced inside an editorial Markdown body so
 * detail pages can present a prominent download card alongside the text.
 */
export function extractAttachedPdfs(markdown: string): AttachedPdfLink[] {
  const results: AttachedPdfLink[] = [];
  const seen = new Set<string>();
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;

  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(markdown)) !== null) {
    const label = match[1]?.trim();
    const rawHref = match[2]?.trim();
    if (!label || !rawHref) continue;
    const classified = classifySafeHref(rawHref);
    if (classified.kind !== "internal" && classified.kind !== "external") {
      continue;
    }
    if (/\.pdf(?:[?#].*)?$/i.test(classified.href) && !seen.has(classified.href)) {
      seen.add(classified.href);
      results.push({ label, href: classified.href });
    }
  }

  return results;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: [label](href), **bold**, *italic*, or `code`
  const tokenRegex =
    /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;

  let lastIndex = 0;
  let tokenIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${tokenIndex++}`;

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
            className="font-medium text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-4 transition-colors hover:decoration-[var(--brand)]"
          >
            {label}
            <span className="sr-only"> (отваря се в нов прозорец)</span>
          </a>
        );
      } else if (classified.kind === "contact" || classified.kind === "hash") {
        nodes.push(
          <a
            key={key}
            href={classified.href}
            className="font-medium text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-4 transition-colors hover:decoration-[var(--brand)]"
          >
            {label}
          </a>
        );
      } else if (classified.kind === "internal") {
        nodes.push(
          <Link
            key={key}
            href={classified.href}
            className="font-medium text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-4 transition-colors hover:decoration-[var(--brand)]"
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
      nodes.push(
        <em key={key} className="italic">
          {renderInline(match[4], `${key}-i`)}
        </em>
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="rounded-md bg-muted px-1.5 py-0.5 text-[0.875em] font-medium text-foreground"
        >
          {match[5]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type MarkdownBlock =
  | { type: "heading"; level: 2 | 3 | 4; text: string }
  | { type: "paragraph"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "blockquote"; lines: string[] }
  | { type: "hr" };

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1]?.length ?? 2;
      // Reserve h1 for page title; clamp headings to h2..h4
      const level = (hashes <= 2 ? 2 : hashes === 3 ? 3 : 4) as 2 | 3 | 4;
      blocks.push({ type: "heading", level, text: headingMatch[2]!.trim() });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test((lines[i] ?? "").trim())) {
        quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const current = (lines[i] ?? "").trim();
      if (
        !current ||
        /^(#{1,4})\s+/.test(current) ||
        /^[-*+]\s+/.test(current) ||
        /^\d+\.\s+/.test(current) ||
        /^>\s?/.test(current) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      i += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
    }
  }

  return blocks;
}

export function EditorialProse({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 text-[1.03125rem] leading-[1.72] text-foreground",
        className
      )}
    >
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;

        switch (block.type) {
          case "heading": {
            if (block.level === 2) {
              return (
                <h2
                  key={key}
                  className="mt-4 text-2xl font-bold tracking-tight text-foreground first:mt-0"
                >
                  {renderInline(block.text, key)}
                </h2>
              );
            }
            if (block.level === 3) {
              return (
                <h3
                  key={key}
                  className="mt-3 text-xl font-bold tracking-tight text-foreground first:mt-0"
                >
                  {renderInline(block.text, key)}
                </h3>
              );
            }
            return (
              <h4
                key={key}
                className="mt-2 text-lg font-bold text-foreground first:mt-0"
              >
                {renderInline(block.text, key)}
              </h4>
            );
          }

          case "paragraph":
            return (
              <p key={key} className="text-foreground/95">
                {renderInline(block.text, key)}
              </p>
            );

          case "ul":
            return (
              <ul
                key={key}
                className="flex flex-col gap-2 pl-6 text-foreground/95 marker:text-[var(--brand)] list-disc"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`} className="pl-1">
                    {renderInline(item, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol
                key={key}
                className="flex flex-col gap-2 pl-6 text-foreground/95 marker:font-semibold marker:text-[var(--brand)] list-decimal"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`} className="pl-1">
                    {renderInline(item, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ol>
            );

          case "blockquote":
            return (
              <blockquote
                key={key}
                className="my-1 rounded-r-[var(--radius-sm)] border-l-4 border-[var(--brand)] bg-[var(--brand-soft)] px-4 py-3 text-foreground/90"
              >
                {block.lines.map((line, lineIdx) => (
                  <p key={`${key}-q-${lineIdx}`}>
                    {renderInline(line, `${key}-q-${lineIdx}`)}
                  </p>
                ))}
              </blockquote>
            );

          case "hr":
            return <hr key={key} className="my-2 border-border" />;
        }
      })}
    </div>
  );
}
