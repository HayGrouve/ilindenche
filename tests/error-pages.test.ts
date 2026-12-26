import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";

const SECRET = "ENOENT: content/settings/site.json";

describe.each([
  ["error.tsx", ErrorPage],
  ["global-error.tsx", GlobalError],
])("%s", (_name, Page) => {
  const html = renderToStaticMarkup(
    React.createElement(Page, {
      error: Object.assign(new Error(SECRET), { digest: "digest-123" }),
    })
  );

  it("explains the failure in Bulgarian", () => {
    expect(html).toMatch(/<h1[^>]*>Възникна грешка</);
    expect(html).toContain("не може да се покаже в момента");
  });

  it("offers a retry and a way to the homepage", () => {
    expect(html).toMatch(/<button type="button"[^>]*>Опитайте отново<\/button>/);
    expect(html).toMatch(/<a href="\/" class="btn-pill-outline">Начало<\/a>/);
  });

  it("shows no technical details", () => {
    expect(html).not.toContain(SECRET);
    expect(html).not.toContain("digest-123");
  });
});

describe("error.tsx", () => {
  it("links to the contacts page", () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorPage, { error: new Error(SECRET) })
    );
    expect(html).toMatch(/<a [^>]*href="\/kontakti"[^>]*>Свържете се с нас<\/a>/);
  });
});

describe("global-error.tsx", () => {
  it("is a complete Bulgarian document with a title", () => {
    const html = renderToStaticMarkup(
      React.createElement(GlobalError, { error: new Error(SECRET) })
    );
    expect(html).toMatch(/^<html lang="bg"/);
    expect(html).toContain("<body");
    expect(html).toMatch(/<title>Възникна грешка[^<]*<\/title>/);
  });
});
