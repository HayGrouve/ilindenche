// @vitest-environment happy-dom
import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/Header";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

let container: HTMLElement;
let root: Root;

const toggles = () =>
  container.querySelectorAll<HTMLButtonElement>("nav button[aria-expanded]");
const panel = () => container.querySelector<HTMLElement>(".nav-menu");
const focus = (element: HTMLElement) => React.act(async () => element.focus());

beforeEach(async () => {
  // vitest compiles JSX to React.createElement; LogoMark has no React import.
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await React.act(async () => root.render(React.createElement(Header)));
  await focus(toggles()[0]);
  await React.act(async () => toggles()[0].click());
  expect(panel()).not.toBeNull();
});

afterEach(async () => {
  await React.act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("header dropdown and keyboard focus", () => {
  it("stays open while focus moves between the button and the items", async () => {
    const links = panel()!.querySelectorAll("a");
    await focus(links[0]);
    await focus(links[links.length - 1]);
    await focus(toggles()[0]);
    expect(panel()).not.toBeNull();
  });

  it("closes when focus goes past the last item", async () => {
    const links = panel()!.querySelectorAll("a");
    await focus(links[links.length - 1]);
    await focus(toggles()[1]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(toggles()[1]);
  });

  it("closes when focus goes back before the button", async () => {
    await focus(container.querySelector<HTMLElement>('a[href="/"]')!);
    expect(panel()).toBeNull();
  });

  it("stays open when focus is lost without landing anywhere", async () => {
    const link = panel()!.querySelector("a")!;
    await focus(link);
    await React.act(async () => link.blur());
    expect(panel()).not.toBeNull();
  });

  it("returns focus to the button on Escape", async () => {
    await focus(panel()!.querySelector("a")!);
    await React.act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(toggles()[0]);
  });

  it("switches to the other dropdown", async () => {
    await focus(toggles()[1]);
    await React.act(async () => toggles()[1].click());
    expect(toggles()[0].getAttribute("aria-expanded")).toBe("false");
    expect(toggles()[1].getAttribute("aria-expanded")).toBe("true");
  });
});
