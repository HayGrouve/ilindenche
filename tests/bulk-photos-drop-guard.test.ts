/**
 * Stray file drops must not make the browser open the photo in place of the
 * editor, while drop areas that handled the event keep working.
 */
import { describe, expect, it } from "vitest";
import {
  installStrayFileDropGuard,
  isFileDrag,
} from "../tina/fields/bulk-photos/stray-drop-guard";

function dragEvent(type: string, types: string[], handled = false) {
  const event = new Event(type, { cancelable: true }) as Event & {
    dataTransfer: { types: string[]; dropEffect: string };
  };
  event.dataTransfer = { types, dropEffect: "copy" };
  if (handled) event.preventDefault();
  return event;
}

describe("installStrayFileDropGuard", () => {
  it("installs once per target", () => {
    const target = new EventTarget();
    expect(installStrayFileDropGuard(target)).toBe(true);
    expect(installStrayFileDropGuard(target)).toBe(false);
  });

  it("stops the browser from opening files dropped outside a drop area", () => {
    const target = new EventTarget();
    installStrayFileDropGuard(target);

    const over = dragEvent("dragover", ["Files"]);
    target.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe("none");

    const drop = dragEvent("drop", ["Files"]);
    target.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
  });

  it("leaves drops that a drop area already handled, and non-file drags, alone", () => {
    const target = new EventTarget();
    installStrayFileDropGuard(target);

    // e.g. Tina's image field or media manager accepted it.
    const handledOver = dragEvent("dragover", ["Files"], true);
    target.dispatchEvent(handledOver);
    expect(handledOver.dataTransfer.dropEffect).toBe("copy");

    // Text or a list row being dragged.
    const text = dragEvent("drop", ["text/plain"]);
    target.dispatchEvent(text);
    expect(text.defaultPrevented).toBe(false);
  });

  it("recognises file drags", () => {
    expect(isFileDrag(dragEvent("dragover", ["Files", "image/jpeg"]))).toBe(true);
    expect(isFileDrag(dragEvent("dragover", ["text/uri-list"]))).toBe(false);
    expect(isFileDrag(new Event("dragover"))).toBe(false);
  });
});
