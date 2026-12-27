// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import * as React from "react";
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
  imageConfigDefault,
  type ImageConfigComplete,
} from "next/dist/shared/lib/image-config";
import { ImageConfigContext } from "next/dist/shared/lib/image-config-context.shared-runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteImage } from "@/components/shared/SiteImage";
import nextConfig from "../next.config";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const PHOTO = "https://media.ilindenche.net/events/izmislena/01.jpg";
const PROPS = {
  src: PHOTO,
  alt: "Измислена снимка",
  fill: true,
  sizes: "(max-width: 640px) 50vw, 25vw",
  className: "object-cover",
};

/** A photo with the image settings of this site; `next build` sets them. */
const photo = (extra: { priority?: boolean } = {}) =>
  React.createElement(
    ImageConfigContext.Provider,
    {
      value: {
        ...imageConfigDefault,
        ...nextConfig.images,
      } as ImageConfigComplete,
    },
    React.createElement(SiteImage, { ...PROPS, ...extra })
  );

let container: HTMLElement;
let root: Root | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  container.remove();
  vi.restoreAllMocks();
});

const getImg = () => container.querySelector("img")!;

/** Hydrates a photo that the browser has already loaded, or not. */
async function hydrate(state: { complete: boolean; naturalWidth: number }) {
  container.innerHTML = renderToString(photo());
  const img = getImg();
  for (const [name, value] of Object.entries(state)) {
    Object.defineProperty(img, name, { configurable: true, value });
  }
  const setAttribute = vi.spyOn(img, "setAttribute");
  const onRecoverableError = vi.fn();
  await act(async () => {
    root = hydrateRoot(container, photo(), { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(getImg()).toBe(img);
  // Setting `src`, even to the same address, would request the photo again.
  expect(setAttribute.mock.calls.map(([name]) => name)).not.toContain("src");
  return img;
}

describe("SiteImage", () => {
  it("loads the original, never a resized copy", () => {
    for (const extra of [{}, { priority: true }]) {
      const html = renderToString(photo(extra));
      expect(html).toContain(`src="${PHOTO}"`);
      expect(html).not.toMatch(/_next\/image|srcset/i);
    }
  });

  it("loads photos lazily, except those with priority", () => {
    expect(renderToString(photo())).toContain('loading="lazy"');

    const html = renderToString(photo({ priority: true }));
    expect(html).not.toContain('loading="lazy"');
    expect(html).toContain(`<link rel="preload" as="image" href="${PHOTO}"/>`);
  });

  it("shows the alt text of a photo that failed before hydration", async () => {
    const img = await hydrate({ complete: true, naturalWidth: 0 });
    expect(img.style.color).toBe("");
    expect(img.alt).toBe(PROPS.alt);
  });

  it.each([
    ["still loading", { complete: false, naturalWidth: 0 }],
    ["loaded", { complete: true, naturalWidth: 640 }],
  ])("leaves a photo that is %s at hydration alone", async (_name, state) => {
    const img = await hydrate(state);
    expect(img.style.color).toBe("transparent");
  });

  it("does not try again when a photo fails", async () => {
    await act(async () => {
      root = createRoot(container);
      root.render(photo());
    });
    const img = getImg();
    const setAttribute = vi.spyOn(img, "setAttribute");
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        img.dispatchEvent(new Event("error"));
      });
    }
    expect(getImg()).toBe(img);
    expect(setAttribute.mock.calls.map(([name]) => name)).not.toContain("src");
    expect(img.style.color).toBe("");
  });

  it("is the only file in src that uses next/image", () => {
    const srcRoot = path.resolve(__dirname, "../src");
    const users = fs
      .readdirSync(srcRoot, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) =>
        /["']next\/image["']/.test(
          fs.readFileSync(path.join(srcRoot, file), "utf8")
        )
      );
    expect(users).toEqual([path.join("components", "shared", "SiteImage.tsx")]);
  });
});
