// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GlobalError from "@/app/global-error";

const SECRET = "ENOENT: content/settings/site.json";
const error = Object.assign(new Error(SECRET), { digest: "digest-123" });

describe("global-error.tsx markup", () => {
  const html = renderToStaticMarkup(React.createElement(GlobalError, { error }));

  it("is a complete Bulgarian document that names the kindergarten", () => {
    expect(html).toMatch(/^<html lang="bg"/);
    expect(html).toMatch(/<title>Възникна грешка[^<]*„Илинденче“[^<]*<\/title>/);
    expect(html).toMatch(/<p [^>]*>Детска градина № 52 „Илинденче“, София<\/p>/);
    expect(html).toContain("не може да се покаже в момента");
  });

  it("links to the home page and the contacts", () => {
    expect(html).toMatch(/<a href="\/" [^>]*>Начало<\/a>/);
    expect(html).toMatch(/<a href="\/kontakti" [^>]*>Свържете се с нас<\/a>/);
  });

  it("shows no technical details", () => {
    expect(html).not.toContain(SECRET);
    expect(html).not.toContain("digest-123");
  });
});

describe("global-error.tsx behaviour", () => {
  let root: Root;
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    logged = vi.spyOn(console, "error").mockImplementation(() => {});
    // The component renders <html>, so it takes over the document.
    root = createRoot(document);
    React.act(() => root.render(React.createElement(GlobalError, { error })));
  });

  afterEach(() => {
    React.act(() => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("logs the error to the console", () => {
    expect(logged).toHaveBeenCalledWith(error);
  });

  it("moves focus to the heading", () => {
    const heading = document.querySelector("h1");
    expect(heading?.textContent).toBe("Възникна грешка");
    expect(document.activeElement).toBe(heading);
  });

  it("reloads the page on retry", () => {
    const reload = vi
      .spyOn(window.location, "reload")
      .mockImplementation(() => {});
    const button = document.querySelector("button");
    expect(button?.textContent).toBe("Опитайте отново");
    expect(reload).not.toHaveBeenCalled();
    React.act(() => button?.click());
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe("error.tsx", () => {
  it("does not exist anywhere in src/app", () => {
    const found = fs
      .readdirSync(path.resolve(__dirname, "../src/app"), {
        recursive: true,
        encoding: "utf8",
      })
      .filter((file) => /^error\.[jt]sx?$/.test(path.basename(file)));
    expect(
      found,
      "error.tsx made hydration fail at random (React #418, 10 of 591 loads). See src/app/global-error.tsx before adding one."
    ).toEqual([]);
  });
});
