/**
 * The bulk upload summary must survive Tina's brief "pristine" flips (opening
 * or closing a photo in the list) and go away only on a real save or reset.
 */
import { describe, expect, it, vi } from "vitest";
import {
  formInstanceKey,
  watchFormSaveAndReset,
  type WatchableForm,
} from "../tina/fields/bulk-photos/form-watch";

interface FakeState {
  pristine: boolean;
  submitting: boolean;
  submitSucceeded: boolean;
}

/** A stand-in for Tina's Form: final-form-like subscribe plus reset(). */
function fakeForm() {
  let state: FakeState = { pristine: true, submitting: false, submitSucceeded: false };
  const listeners = new Set<(s: FakeState) => void>();
  const update = (next: Partial<FakeState>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener(state));
  };
  const resetSpy = vi.fn(async () => update({ pristine: true }));
  const form: WatchableForm = {
    finalForm: {
      subscribe: (listener) => {
        listeners.add(listener);
        listener(state);
        return () => listeners.delete(listener);
      },
    },
    reset: resetSpy,
  };
  return { form, update, resetSpy };
}

describe("watchFormSaveAndReset", () => {
  it("ignores pristine flips while a photo is opened and closed", () => {
    const { form, update } = fakeForm();
    const onDone = vi.fn();
    watchFormSaveAndReset(form, onDone);

    // Logged in the browser: false, true, false, true, false.
    for (const pristine of [false, true, false, true, false]) update({ pristine });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("fires after a successful save, not after a refused one", () => {
    const { form, update } = fakeForm();
    const onDone = vi.fn();
    watchFormSaveAndReset(form, onDone);

    update({ pristine: false });
    update({ submitting: true });
    update({ submitting: false, submitSucceeded: false }); // e.g. a required field empty
    expect(onDone).not.toHaveBeenCalled();

    update({ submitting: true });
    update({ submitting: false, submitSucceeded: true, pristine: true });
    expect(onDone).toHaveBeenCalledTimes(1);

    // Later pristine flips after the save still do nothing.
    update({ pristine: false });
    update({ pristine: true });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("fires after a reset and still runs Tina's own reset", async () => {
    const { form, resetSpy } = fakeForm();
    const onDone = vi.fn();
    watchFormSaveAndReset(form, onDone);
    await form.reset();
    expect(resetSpy).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("installs once per form, however often the list remounts", async () => {
    const { form, update } = fakeForm();
    const onDone = vi.fn();
    watchFormSaveAndReset(form, onDone);
    watchFormSaveAndReset(form, onDone);
    update({ submitting: true });
    update({ submitting: false, submitSucceeded: true });
    await form.reset();
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});

describe("formInstanceKey", () => {
  it("differs between two new forms with the same document id", () => {
    const first = { id: "content/events/new-post.mdx" };
    const second = { id: "content/events/new-post.mdx" };
    expect(formInstanceKey(first)).toBe(formInstanceKey(first));
    expect(formInstanceKey(first)).not.toBe(formInstanceKey(second));
  });
});
