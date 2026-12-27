// @vitest-environment happy-dom
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoGallery } from "@/components/editorial/PhotoGallery";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const PHOTOS = ["01", "02"].map((name) => ({
  src: `https://media.ilindenche.net/events/izmislena/${name}.jpg`,
  alt: "",
}));

let container: HTMLElement;
let root: Root;

beforeEach(async () => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () =>
    root.render(
      React.createElement(PhotoGallery, {
        photos: PHOTOS,
        fallbackTitle: "Измислено събитие",
      })
    )
  );
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const getDialog = () => document.querySelector('[role="dialog"]');

describe("PhotoGallery", () => {
  it("opens the original photo in the viewer and closes it with Escape", async () => {
    expect(getDialog()).toBeNull();

    await act(async () =>
      container.querySelectorAll<HTMLElement>("li button")[1].click()
    );
    const shown = getDialog()?.querySelector('[aria-hidden="false"] img');
    expect(shown?.getAttribute("src")).toContain("02.jpg");

    await act(async () => {
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    });
    await vi.waitFor(() => expect(getDialog()).toBeNull());
  });
});
