// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyEmailButton } from "@/components/pages/CopyEmailButton";

const EMAIL = "primer@example.com";

let container: HTMLElement;
let root: Root;

const button = () => container.querySelector("button")!;
const status = () => container.querySelector('[role="status"]')!;
const click = () => act(async () => button().click());

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(createElement(CopyEmailButton, { email: EMAIL })));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** `undefined` is what the browser gives outside HTTPS. */
function stubClipboard(clipboard: Pick<Clipboard, "writeText"> | undefined) {
  vi.spyOn(navigator, "clipboard", "get").mockReturnValue(clipboard as Clipboard);
}

describe("CopyEmailButton", () => {
  it("copies the address, says so once and goes back to its label", async () => {
    const writeText = vi.fn(async () => {});
    stubClipboard({ writeText });
    expect(status().textContent).toBe("");

    await click();
    expect(writeText).toHaveBeenCalledWith(EMAIL);
    expect(button().textContent).toBe("Копирано");
    expect(status().textContent).toBe("Имейлът е копиран.");
    expect(status().className).toBe("sr-only");

    await act(async () => vi.advanceTimersByTime(2500));
    expect(button().textContent).toBe("Копирайте имейла");
    expect(status().textContent).toBe("");
  });

  it.each([
    ["writeText rejects", { writeText: () => Promise.reject(new Error("denied")) }],
    ["there is no navigator.clipboard", undefined],
  ])("shows and announces the address when %s", async (_, clipboard) => {
    stubClipboard(clipboard);
    const region = status();

    await click();
    // The same live region, now visible: one announcement.
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(status()).toBe(region);
    expect(region.className).not.toContain("sr-only");
    expect(region.textContent).toContain("не можа да се копира");
    expect(region.querySelector(".select-all")!.textContent).toBe(EMAIL);
    expect(button().textContent).toBe("Копирайте имейла");

    // It stays while the visitor copies by hand.
    await act(async () => vi.advanceTimersByTime(60_000));
    expect(region.textContent).toContain(EMAIL);
  });

  it("replaces the failure text when a second try succeeds", async () => {
    stubClipboard(undefined);
    await click();
    stubClipboard({ writeText: async () => {} });
    await click();
    expect(status().textContent).toBe("Имейлът е копиран.");
    expect(status().className).toBe("sr-only");
  });

  it("leaves no timer behind on unmount", async () => {
    stubClipboard({ writeText: async () => {} });
    await click();
    await act(async () => root.unmount());
    expect(vi.getTimerCount()).toBe(0);
    root = createRoot(container);
  });
});
