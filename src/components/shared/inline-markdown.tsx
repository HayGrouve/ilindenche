import * as React from "react";
import Link from "next/link";
import { PROSE_LINK } from "@/components/pages/page-parts";
import { classifySafeHref } from "./url-safety";

/**
 * Inline Markdown shared by `EditorialProse` and `MarkdownProse`.
 *
 * TinaCMS escapes punctuation that could be read as formatting when it saves a
 * text (`info\@edu.mon.bg`, `[имейл](mailto\:info@edu.mon.bg)`), marks a line
 * break with a `\` at the end of the line and writes some spaces and breaks as
 * character references (`&#x20;`). All of that is undone here.
 */

const ESCAPED_PUNCTUATION_RE = /\\([!-/:-@[-`{-~])/g;
const PLACEHOLDER_BASE = 0xe000;
const PLACEHOLDER_RE = /[\ue000-\ue07f]/g;

/**
 * Swaps every `\x` for one private-use character, so escaped punctuation is
 * never taken for formatting; `unescapeText` / `unescapeCode` swap it back.
 */
function protectEscapes(text: string): string {
  return text.replace(ESCAPED_PUNCTUATION_RE, (_match, char: string) =>
    String.fromCharCode(PLACEHOLDER_BASE + char.charCodeAt(0))
  );
}

function placeholderToChar(placeholder: string): string {
  return String.fromCharCode(placeholder.charCodeAt(0) - PLACEHOLDER_BASE);
}

function unescapeText(text: string): string {
  return text
    .replace(/&#x([0-9a-f]{1,6});|&#(\d{1,7});/gi, (match, hex, decimal) => {
      const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(PLACEHOLDER_RE, placeholderToChar);
}

/** Backslashes are literal inside `code`, so they are put back. */
function unescapeCode(text: string): string {
  return text.replace(PLACEHOLDER_RE, (char) => `\\${placeholderToChar(char)}`);
}

const LINK_SOURCE = String.raw`\[([^\]]+)\]\((?:<([^<>]+)>|([^)\s]+))\)`;

// link | ***bold italic*** | **bold** (may hold *italic*) | *italic* | `code`
const INLINE_TOKEN_SOURCE = [
  LINK_SOURCE,
  String.raw`\*\*\*([^*]+)\*\*\*`,
  String.raw`\*\*((?:[^*]|\*[^*]+\*)+)\*\*`,
  String.raw`\*([^*]+)\*`,
  "`([^`]+)`",
].join("|");

/** Every `[label](href)` in a text, unescaped. */
export function extractMarkdownLinks(
  markdown: string
): { label: string; href: string }[] {
  return [
    ...protectEscapes(markdown).matchAll(new RegExp(LINK_SOURCE, "g")),
  ].map((match) => ({
    label: unescapeText(match[1]).trim(),
    href: unescapeText(match[2] ?? match[3]).trim(),
  }));
}

const HARD_BREAK_RE = /(?: {2,}|\\)$/;

/** Joins the lines of one paragraph; hard line breaks stay as `\n`. */
export function joinParagraphLines(lines: readonly string[]): string {
  return lines
    .map((line, index) => {
      const text = line.replace(/\\$/, "").trim();
      if (index === lines.length - 1) return text;
      return `${text}${HARD_BREAK_RE.test(line) ? "\n" : " "}`;
    })
    .join("");
}

/**
 * Reads the items of a list that starts at `start`. The editor saves a line
 * break inside an item as a `\` followed by an indented line.
 */
export function readListItems(
  lines: readonly string[],
  start: number,
  markerRe: RegExp
): { items: string[]; next: number } {
  const items: string[] = [];
  let i = start;
  while (i < lines.length && markerRe.test(lines[i].trim())) {
    const itemLines = [lines[i].trimStart().replace(markerRe, "")];
    i += 1;
    while (
      i < lines.length &&
      /\\$/.test(itemLines[itemLines.length - 1]) &&
      /^\s+\S/.test(lines[i])
    ) {
      itemLines.push(lines[i]);
      i += 1;
    }
    items.push(joinParagraphLines(itemLines));
  }
  return { items, next: i };
}

export interface InlineMarkdownOptions {
  /** Contents of a link that opens in a new tab; the plain label by default. */
  renderExternalLabel?: (label: string) => React.ReactNode;
  renderCode: (code: string, key: string) => React.ReactNode;
}

function renderText(text: string, keyPrefix: string): React.ReactNode[] {
  return unescapeText(text)
    .split("\n")
    .flatMap((line, index) =>
      index === 0 ? [line] : [<br key={`${keyPrefix}-br-${index}`} />, line]
    );
}

function renderLink(
  label: string,
  href: string,
  key: string,
  options: InlineMarkdownOptions
): React.ReactNode {
  const classified = classifySafeHref(href);
  if (classified.kind === "external") {
    return (
      <a
        key={key}
        href={classified.href}
        target="_blank"
        rel="noopener noreferrer"
        className={PROSE_LINK}
      >
        {options.renderExternalLabel?.(label) ?? label}
        <span className="sr-only"> (отваря се в нов прозорец)</span>
      </a>
    );
  }
  if (classified.kind === "contact" || classified.kind === "hash") {
    return (
      <a key={key} href={classified.href} className={PROSE_LINK}>
        {label}
      </a>
    );
  }
  if (classified.kind === "internal") {
    return (
      <Link key={key} href={classified.href} className={PROSE_LINK}>
        {label}
      </Link>
    );
  }
  return <span key={key}>{label}</span>;
}

function renderProtected(
  text: string,
  keyPrefix: string,
  options: InlineMarkdownOptions
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;

  for (const match of text.matchAll(new RegExp(INLINE_TOKEN_SOURCE, "g"))) {
    const key = `${keyPrefix}-${tokenIndex++}`;
    if (match.index > lastIndex) {
      nodes.push(...renderText(text.slice(lastIndex, match.index), `${key}-t`));
    }

    const [, label, angleHref, href, boldItalic, bold, italic, code] = match;
    if (label !== undefined) {
      nodes.push(
        renderLink(
          unescapeText(label),
          unescapeText(angleHref ?? href),
          key,
          options
        )
      );
    } else if (boldItalic !== undefined) {
      nodes.push(
        <strong key={key} className="font-bold text-foreground">
          <em className="italic">
            {renderProtected(boldItalic, `${key}-bi`, options)}
          </em>
        </strong>
      );
    } else if (bold !== undefined) {
      nodes.push(
        <strong key={key} className="font-bold text-foreground">
          {renderProtected(bold, `${key}-b`, options)}
        </strong>
      );
    } else if (italic !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {renderProtected(italic, `${key}-i`, options)}
        </em>
      );
    } else {
      nodes.push(options.renderCode(unescapeCode(code), key));
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(...renderText(text.slice(lastIndex), `${keyPrefix}-end`));
  }
  return nodes;
}

/** Renders one run of inline Markdown (a paragraph, list item, cell…). */
export function renderInlineMarkdown(
  text: string,
  keyPrefix: string,
  options: InlineMarkdownOptions
): React.ReactNode[] {
  return renderProtected(protectEscapes(text), keyPrefix, options);
}
