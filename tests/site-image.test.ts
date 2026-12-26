// @vitest-environment happy-dom
import fs from "node:fs";
import path from "node:path";
import * as React from "react";
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import Image from "next/image";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";
import { SiteImage } from "@/components/shared/SiteImage";
import nextConfig from "../next.config";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const PHOTO_A = "https://media.ilindenche.net/events/izmislena/01.jpg";
const PHOTO_B = "https://media.ilindenche.net/events/izmislena/02.jpg";
const PROPS = {
  alt: "Измислена снимка",
  fill: true,
  sizes: "(max-width: 640px) 50vw, 25vw",
  className: "object-cover",
};

let container: HTMLElement;
let root: Root | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  // A browser says so for an image it still loads; happy-dom says "complete".
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  container.remove();
  vi.restoreAllMocks();
});

const photo = (src: string) => React.createElement(SiteImage, { ...PROPS, src });

async function show(node: React.ReactNode) {
  await act(async () => {
    root ??= createRoot(container);
    root.render(node);
  });
}

const getImg = () => container.querySelector("img")!;

/** Tests load nothing, so the browser's answer is set by hand. */
function setLoadState(
  img: HTMLImageElement,
  state: { complete: boolean; naturalWidth: number; currentSrc?: string }
) {
  for (const [name, value] of Object.entries(state)) {
    Object.defineProperty(img, name, { configurable: true, value });
  }
}

const fail = (img: HTMLImageElement) =>
  act(async () => {
    img.dispatchEvent(new Event("error"));
  });

function expectOptimized(img: HTMLImageElement, src: string) {
  const query = `/_next/image?url=${encodeURIComponent(src)}`;
  expect(img.getAttribute("src")).toContain(query);
  expect(img.getAttribute("srcset")).toContain(query);
}

function expectOriginal(img: HTMLImageElement, src: string) {
  expect(img.getAttribute("src")).toBe(src);
  expect(img.hasAttribute("srcset")).toBe(false);
}

describe("SiteImage", () => {
  it.each([{}, { priority: true }])(
    "renders the same markup as next/image (%o)",
    (extra) => {
      const props = { ...PROPS, ...extra, src: PHOTO_A };
      expect(renderToString(React.createElement(SiteImage, props))).toBe(
        renderToString(React.createElement(Image, props))
      );
    }
  );

  it("shows the original when the resized copy fails", async () => {
    await show(photo(PHOTO_A));
    expectOptimized(getImg(), PHOTO_A);

    await fail(getImg());
    expectOriginal(getImg(), PHOTO_A);
    expect(getImg().alt).toBe(PROPS.alt);
    expect(getImg().className).toBe(PROPS.className);
  });

  it("notices a failure from before hydration", async () => {
    container.innerHTML = renderToString(photo(PHOTO_A));
    setLoadState(getImg(), { complete: true, naturalWidth: 0 });
    const onRecoverableError = vi.fn();
    await act(async () => {
      root = hydrateRoot(container, photo(PHOTO_A), { onRecoverableError });
    });

    expectOriginal(getImg(), PHOTO_A);
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it.each([
    ["still loading", { complete: false, naturalWidth: 0 }],
    ["loaded", { complete: true, naturalWidth: 640 }],
  ])("keeps a copy that is %s at hydration", async (_name, state) => {
    container.innerHTML = renderToString(photo(PHOTO_A));
    setLoadState(getImg(), state);
    await act(async () => {
      root = hydrateRoot(container, photo(PHOTO_A));
    });
    expectOptimized(getImg(), PHOTO_A);
  });

  it("does not try again when the original fails too", async () => {
    await show(photo(PHOTO_A));
    await fail(getImg());

    const setAttribute = vi.spyOn(getImg(), "setAttribute");
    await fail(getImg());
    await fail(getImg());
    expect(setAttribute).not.toHaveBeenCalled();
    expectOriginal(getImg(), PHOTO_A);
  });

  it("starts with the resized copy again for a new photo", async () => {
    await show(photo(PHOTO_A));
    await fail(getImg());

    await show(photo(PHOTO_B));
    expectOptimized(getImg(), PHOTO_B);
    await fail(getImg());
    expectOriginal(getImg(), PHOTO_B);

    await show(photo(PHOTO_A));
    expectOptimized(getImg(), PHOTO_A);
  });

  describe("when the window size changes", () => {
    const resize = async () => {
      window.dispatchEvent(new Event("resize"));
      await act(() => vi.advanceTimersByTimeAsync(1000));
    };

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    /** A loaded photo that starts loading another width. */
    async function showPhotoLoadingAnotherWidth() {
      await show(photo(PHOTO_A));
      const img = getImg();
      setLoadState(img, { complete: false, naturalWidth: 0 });
      const { promise, resolve, reject } = Promise.withResolvers<void>();
      const decode = vi.fn(() => promise);
      Object.defineProperty(img, "decode", { value: decode });
      return { img, decode, resolve, reject };
    }

    it("shows the original when the new width fails without an error event", async () => {
      const { img, reject } = await showPhotoLoadingAnotherWidth();
      await resize();
      expectOptimized(img, PHOTO_A);

      setLoadState(img, { complete: true, naturalWidth: 0 });
      await act(async () => reject(new Error("EncodingError")));
      expectOriginal(img, PHOTO_A);
    });

    it("shows the original when the new width has already failed", async () => {
      const { img } = await showPhotoLoadingAnotherWidth();
      setLoadState(img, { complete: true, naturalWidth: 0 });
      await resize();
      expectOriginal(img, PHOTO_A);

      const setAttribute = vi.spyOn(img, "setAttribute");
      await resize();
      expect(setAttribute).not.toHaveBeenCalled();
    });

    it("keeps the new width when it loads", async () => {
      const { img, resolve } = await showPhotoLoadingAnotherWidth();
      await resize();
      setLoadState(img, { complete: true, naturalWidth: 1200 });
      await act(async () => resolve());
      expectOptimized(img, PHOTO_A);
    });

    it("keeps a photo that switched width again and is still loading", async () => {
      const { img, reject } = await showPhotoLoadingAnotherWidth();
      await resize();
      await act(async () => reject(new Error("EncodingError")));
      expectOptimized(img, PHOTO_A);
    });

    it("leaves a loaded photo alone and checks once per change", async () => {
      const { img, decode } = await showPhotoLoadingAnotherWidth();
      for (let i = 0; i < 20; i++) window.dispatchEvent(new Event("resize"));
      await resize();
      expect(decode).toHaveBeenCalledTimes(1);

      setLoadState(img, { complete: true, naturalWidth: 1200 });
      await resize();
      expect(decode).toHaveBeenCalledTimes(1);
      expectOptimized(img, PHOTO_A);
    });

    it("stops checking when the photo is removed", async () => {
      const { decode } = await showPhotoLoadingAnotherWidth();
      window.dispatchEvent(new Event("resize"));
      await show(null);
      expect(vi.getTimerCount()).toBe(0);
      await resize();
      expect(decode).not.toHaveBeenCalled();
    });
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

describe("photo viewer background", () => {
  it("uses a thumbnail's address unless it failed", async () => {
    await show(
      React.createElement(PhotoGallery, {
        photos: [
          { src: PHOTO_A, alt: "" },
          { src: PHOTO_B, alt: "" },
        ],
        fallbackTitle: "Измислено събитие",
      })
    );
    const [first, second] = container.querySelectorAll("img");
    setLoadState(first, {
      complete: true,
      naturalWidth: 640,
      currentSrc: PHOTO_A,
    });
    setLoadState(second, {
      complete: true,
      naturalWidth: 0,
      currentSrc: PHOTO_B,
    });
    await act(async () => container.querySelector("button")!.click());

    const backgrounds = Array.from(
      document.querySelectorAll<HTMLElement>("[role=dialog] img"),
      (img) => img.parentElement!.style.backgroundImage
    );
    expect(backgrounds).toEqual([expect.stringContaining(PHOTO_A), ""]);
  });
});

describe("image widths", () => {
  /** Defaults of Next.js; copies in these widths may already be cached. */
  const DEFAULT_DEVICE_WIDTHS = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
  const DEFAULT_SMALL_WIDTHS = [16, 32, 48, 64, 96, 128, 256, 384];
  const { deviceSizes = [], imageSizes = [] } = nextConfig.images ?? {};
  const widths = [...imageSizes, ...deviceSizes];

  it("are few, from the defaults and never wider than an original needs", () => {
    expect(DEFAULT_DEVICE_WIDTHS).toEqual(expect.arrayContaining(deviceSizes));
    expect(DEFAULT_SMALL_WIDTHS).toEqual(expect.arrayContaining(imageSizes));
    expect(widths.length).toBeGreaterThan(0);
    expect(widths.length).toBeLessThanOrEqual(4);
    expect(Math.max(...widths)).toBeLessThanOrEqual(1920);
  });

  it("are the ones the photo removal steps check", () => {
    const guide = fs.readFileSync(
      path.resolve(__dirname, "../docs/CMS-GUIDE-BG.md"),
      "utf8"
    );
    const checked = [...guide.matchAll(/\bw=(\d+)/g)].map((m) => Number(m[1]));
    expect(new Set(checked)).toEqual(new Set(widths));
  });
});
