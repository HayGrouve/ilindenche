import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  EditorialProse,
  extractAttachedPdfs,
} from "@/components/editorial/EditorialProse";
import { MarkdownProse } from "@/components/pages/MarkdownProse";

/** What a reader sees: no tags, no screen-reader hints. */
function toText(html: string): string {
  return html
    .replace(/<span class="sr-only">[^<]*<\/span>/g, "")
    .replace(/<br\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// The Markdown below is written exactly as TinaCMS 3 saves it (@tinacms/mdx),
// which escapes punctuation that could be read as formatting.
describe.each([
  ["EditorialProse", EditorialProse],
  ["MarkdownProse", MarkdownProse],
])("%s with text saved by the CMS", (_name, Prose) => {
  const render = (content: string) =>
    renderToStaticMarkup(React.createElement(Prose, { content }));

  it("keeps email links working", () => {
    const html = render(
      "* **Електронна поща:** [a\\_b@edu.mon.bg](mailto\\:a_b@edu.mon.bg)\n"
    );
    expect(html).toContain('href="mailto:a_b@edu.mon.bg"');
    expect(toText(html)).toBe("Електронна поща: a_b@edu.mon.bg");
  });

  it("keeps web links with escaped characters working", () => {
    const html = render(
      "[x (1) \\[2\\]](https://a.bg/f_\\(1\\).pdf) и [q](https://a.bg/?a=1\\&b=2) и [п](<https://a.bg/f%20(1).pdf>)\n"
    );
    expect(html).toContain('href="https://a.bg/f_(1).pdf"');
    expect(html).toContain('href="https://a.bg/?a=1&amp;b=2"');
    expect(html).toContain('href="https://a.bg/f%20(1).pdf"');
    expect(toText(html)).toBe("x (1) [2] и q и п");
  });

  it("shows typed addresses and punctuation without a backslash", () => {
    expect(
      toText(
        render(
          "Пишете на info\\@edu.mon.bg или http\\://a.bg/x\\_y, а\\*б, \\[скоба], \\<b>, \\~ 3\n"
        )
      )
    ).toBe("Пишете на info@edu.mon.bg или http://a.bg/x_y, а*б, [скоба], <b>, ~ 3");
  });

  it("does not turn escaped characters into formatting", () => {
    const html = render("2 \\* 3 \\* 4 и \\`код\\` и \\[а](b)\n\n1\\. първо\n\n\\# знак\n");
    expect(html).not.toMatch(/<(?:em|code|a|ol|h2)\b/);
    expect(toText(html)).toBe("2 * 3 * 4 и `код` и [а](b)1. първо# знак");
  });

  it("shows a line break made in the editor as a line break", () => {
    expect(toText(render("**Дата:** 09.12.2026 г.\\\n**Час:** 10:30\n"))).toBe(
      "Дата: 09.12.2026 г.\nЧас: 10:30"
    );
    expect(render("**ред 1\\\nред 2**\n")).toMatch(
      /<strong[^>]*>ред 1<br\/>ред 2<\/strong>/
    );
    const list = render("* ред 1\\\n  ред 2\n* втора\n");
    expect(list.match(/<li/g)).toHaveLength(2);
    expect(toText(list)).toBe("ред 1\nред 2втора");
  });

  it("renders combined bold and italic", () => {
    const both = render("***и двете*** край\n");
    expect(both).toMatch(/<strong[^>]*><em[^>]*>и двете<\/em><\/strong>/);
    const nested = render("**а *б* в** край\n");
    expect(nested).toMatch(/<strong[^>]*>а <em[^>]*>б<\/em> в<\/strong>/);
    expect(toText(both + nested)).not.toContain("*");
  });

  it("decodes the character references the CMS writes", () => {
    expect(toText(render("&#x20;Здравейте, A & B \\&amp; C\n")).trim()).toBe(
      "Здравейте, A & B &amp; C"
    );
  });

  it("still refuses unsafe links", () => {
    for (const href of ["javascript\\:alert(1)", "javascript:alert", "//evil.bg", "/\\\\evil.bg"]) {
      expect(render(`[х](${href})\n`)).not.toContain("href=");
    }
  });
});

describe("MarkdownProse tables saved by the CMS", () => {
  it("keeps an escaped | inside its cell", () => {
    const html = renderToStaticMarkup(
      React.createElement(MarkdownProse, {
        content: "| a\\|b | x\\@y.bg |\n| ---- | ------- |\n| c    | ред1&#xA;ред2 |\n",
      })
    );
    expect(html.match(/<th /g)).toHaveLength(2);
    expect(html.match(/<td /g)).toHaveLength(2);
    expect(toText(html)).toBe("a|bx@y.bgcред1\nред2");
  });
});

describe("EditorialProse headings under the page title (h1)", () => {
  const render = (content: string) =>
    renderToStaticMarkup(React.createElement(EditorialProse, { content }));
  const headings = (content: string) =>
    [...render(content).matchAll(/<(h[1-6])[^>]*>([^<]*)<\/\1>/g)].map(
      ([, tag, text]) => `${tag} ${text}`
    );

  it("starts at h2 whatever level the editor picked", () => {
    expect(headings("### а\n\nтекст\n\n### б\n")).toEqual(["h2 а", "h2 б"]);
    expect(headings("#### а\n")).toEqual(["h2 а"]);
    expect(headings("# а\n")).toEqual(["h2 а"]);
  });

  it("keeps the nesting without skipping a level", () => {
    expect(headings("## а\n\n### б\n\n#### в\n\n## г\n")).toEqual([
      "h2 а",
      "h3 б",
      "h4 в",
      "h2 г",
    ]);
    expect(headings("### а\n\n#### б\n\n### в\n")).toEqual(["h2 а", "h3 б", "h2 в"]);
    expect(headings("## а\n\n#### б\n\n#### в\n")).toEqual(["h2 а", "h3 б", "h3 в"]);
    expect(headings("### а\n\n## б\n\n### в\n")).toEqual(["h2 а", "h2 б", "h3 в"]);
  });

  it("keeps the size of the level the editor picked", () => {
    expect(render("### а\n")).toMatch(/<h2 class="[^"]*\btype-h3\b/);
    expect(render("## а\n")).toMatch(/<h2 class="[^"]*\btype-h2\b/);
  });

  it("adds no heading to a text without one", () => {
    expect(headings("само текст\n\n* точка\n")).toEqual([]);
    expect(render("")).toBe("");
  });
});

describe("extractAttachedPdfs", () => {
  it("reads PDF links saved by the CMS", () => {
    expect(
      extractAttachedPdfs("[Файл\\_1](https://media.ilindenche.net/documents/a\\_b.pdf)")
    ).toEqual([
      { label: "Файл_1", href: "https://media.ilindenche.net/documents/a_b.pdf" },
    ]);
  });
});
