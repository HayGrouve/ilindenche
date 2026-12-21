/**
 * The bulk upload summary must survive Tina's brief "pristine" flips (opening
 * or closing a photo in the list) and go away only on a real save or reset.
 */
import { createRequire } from "node:module";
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
  initialValues: object;
}

/** A stand-in for Tina's Form: final-form-like subscribe plus reset(). */
function fakeForm() {
  let state: FakeState = {
    pristine: true,
    submitting: false,
    submitSucceeded: false,
    initialValues: {},
  };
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
    // Refused: no new initial values, even if final-form says "succeeded".
    update({ submitting: false, submitSucceeded: true });
    expect(onDone).not.toHaveBeenCalled();

    update({ submitting: true });
    update({ initialValues: { title: "Saved" }, pristine: true });
    update({ submitting: false, submitSucceeded: true });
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
    update({ submitting: false, submitSucceeded: true, initialValues: { a: 1 } });
    await form.reset();
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});

/* The real final-form that TinaCMS uses (it is TinaCMS's own dependency). */
const finalForm = createRequire(require.resolve("tinacms"))("final-form") as {
  createForm: (config: {
    onSubmit: (values: Record<string, unknown>, form: RealFinalForm) => unknown;
    initialValues?: Record<string, unknown>;
  }) => RealFinalForm;
  FORM_ERROR: string;
};

interface RealFinalForm {
  subscribe: WatchableForm["finalForm"]["subscribe"];
  registerField: (
    name: string,
    listener: () => void,
    subscription: Record<string, boolean>
  ) => () => void;
  change: (name: string, value: unknown) => void;
  submit: () => Promise<unknown> | undefined;
  initialize: (values: Record<string, unknown>) => void;
  getState: () => { pristine: boolean; submitSucceeded: boolean };
}

/**
 * A Tina-like form around a real final-form: `handleSubmit` is copied from
 * TinaCMS 3.15 (Form#handleSubmit), so a refusal thrown by `beforeSubmit`
 * becomes `{ [FORM_ERROR]: undefined }` exactly as in the editor.
 */
function tinaLikeForm(beforeSubmit: () => void, awaitFirst = true) {
  const handleSubmit = async (
    values: Record<string, unknown>,
    form: RealFinalForm
  ) => {
    try {
      // Tina awaits beforeSubmit and the save request before initialize().
      if (awaitFirst) await Promise.resolve();
      beforeSubmit();
      form.initialize(values);
      return undefined;
    } catch (error) {
      return { [finalForm.FORM_ERROR]: error };
    }
  };
  const real = finalForm.createForm({
    onSubmit: handleSubmit,
    initialValues: { title: "", photos: [] },
  });
  real.registerField("title", () => undefined, { value: true });
  real.registerField("photos", () => undefined, { value: true });
  const form: WatchableForm = { finalForm: real, reset: () => undefined };
  return { form, real };
}

describe("watchFormSaveAndReset with a real final-form", () => {
  it("keeps the summary when beforeSubmit refuses the save by throwing undefined", async () => {
    const { form, real } = tinaLikeForm(() => {
      // As tina/fields/save-refusal.ts: refuseSave throws `undefined`.
      throw undefined;
    });
    const onDone = vi.fn();
    watchFormSaveAndReset(form, onDone);

    real.change("photos", [{ src: "https://media.ilindenche.net/albums/a.webp" }]);
    await real.submit();

    // The trap: final-form calls this a success, the save did not happen.
    expect(real.getState().submitSucceeded).toBe(true);
    expect(real.getState().pristine).toBe(false);
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "clears it after a real save, which re-initializes the form (await first: %s)",
    async (awaitFirst) => {
      const { form, real } = tinaLikeForm(() => undefined, awaitFirst);
      const onDone = vi.fn();
      watchFormSaveAndReset(form, onDone);

      real.change("title", "Пролет");
      await real.submit();

      expect(real.getState().pristine).toBe(true);
      expect(onDone).toHaveBeenCalledTimes(1);
    }
  );
});

describe("formInstanceKey", () => {
  it("differs between two new forms with the same document id", () => {
    const first = { id: "content/events/new-post.mdx" };
    const second = { id: "content/events/new-post.mdx" };
    expect(formInstanceKey(first)).toBe(formInstanceKey(first));
    expect(formInstanceKey(first)).not.toBe(formInstanceKey(second));
  });
});
