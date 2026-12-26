import * as React from "react";
import {
  extractMarkdownLinks,
  joinParagraphLines,
  readListItems,
  renderInlineMarkdown,
} from "@/components/shared/inline-markdown";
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

  for (const { label, href } of extractMarkdownLinks(markdown)) {
    if (!label || !href) continue;
    const classified = classifySafeHref(href);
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
  return renderInlineMarkdown(text, keyPrefix, {
    renderCode: (code, key) => (
      <code
        key={key}
        className="rounded-md bg-band-warm px-2 py-0.5 font-medium text-foreground"
      >
        {code}
      </code>
    ),
  });
}

type HeadingTag = "h2" | "h3" | "h4";

type MarkdownBlock =
  | { type: "heading"; level: 2 | 3 | 4; tag: HeadingTag; text: string }
  | { type: "paragraph"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "blockquote"; lines: string[] }
  | { type: "hr" };

/**
 * The tag for a heading, given the levels of the headings it may sit under
 * (`parents`, updated here). The page title is the h1, so the text starts at
 * h2 and never skips a level: `###` alone gives h2, `##` then `####` h2, h3.
 */
function nextHeadingTag(parents: number[], level: number): HeadingTag {
  while (parents.length > 0 && parents[parents.length - 1]! >= level) {
    parents.pop();
  }
  parents.push(level);
  return parents.length === 1 ? "h2" : parents.length === 2 ? "h3" : "h4";
}

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const headingParents: number[] = [];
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
      blocks.push({
        type: "heading",
        level,
        tag: nextHeadingTag(headingParents, level),
        text: headingMatch[2]!.trim(),
      });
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
      const { items, next } = readListItems(lines, i, /^[-*+]\s+/);
      blocks.push({ type: "ul", items });
      i = next;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const { items, next } = readListItems(lines, i, /^\d+\.\s+/);
      blocks.push({ type: "ol", items });
      i = next;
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
      paragraphLines.push(lines[i] ?? "");
      i += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: joinParagraphLines(paragraphLines) });
    }
  }

  return blocks;
}

/** Headings keep the size of the level picked in the editor. */
const HEADING_CLASS = {
  2: "mt-6 type-h2 font-bold text-foreground first:mt-0",
  3: "mt-4 type-h3 font-bold text-foreground first:mt-0",
  4: "mt-2 type-lead font-bold text-foreground first:mt-0",
} as const;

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
        "flex max-w-[68ch] flex-col gap-5 type-body text-foreground",
        className
      )}
    >
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;

        switch (block.type) {
          case "heading": {
            const HeadingTag = block.tag;
            return (
              <HeadingTag key={key} className={HEADING_CLASS[block.level]}>
                {renderInline(block.text, key)}
              </HeadingTag>
            );
          }

          case "paragraph":
            return (
              <p key={key}>
                {renderInline(block.text, key)}
              </p>
            );

          case "ul":
            return (
              <ul
                key={key}
                className="flex list-disc flex-col gap-2 pl-6 marker:text-brand"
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
                className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-brand marker:tabular-nums"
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
                className="my-1 space-y-2 rounded-2xl border-l-4 border-brand-accent bg-band-warm px-5 py-4 text-foreground"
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
