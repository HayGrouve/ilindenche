/**
 * A refused Save must not leave the form stuck (tina/fields/save-refusal.ts).
 * This replays what TinaCMS does with a thrown refusal on the installed
 * TinaCMS and final-form, and fails when an upgrade changes it.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { refuseSave, SaveRefusal } from "../tina/fields/save-refusal";

const tinaDistPath = path.resolve(__dirname, "../node_modules/tinacms/dist/index.js");
const tinaDist = fs.readFileSync(tinaDistPath, "utf8");
// final-form as TinaCMS itself loads it.
const { createForm, FORM_ERROR } = createRequire(tinaDistPath)("final-form") as {
  createForm: (config: Record<string, unknown>) => {
    registerField: (name: string, subscriber: () => void, subscription: Record<string, boolean>) => void;
    change: (name: string, value: unknown) => void;
    submit: () => Promise<unknown> | undefined;
    getState: () => { invalid: boolean; submitError?: unknown; dirty: boolean };
  };
  FORM_ERROR: string;
};

/** Tina's Form.handleSubmit: what `beforeSubmit` throws becomes the form error. */
function tinaForm(beforeSubmit: () => Promise<unknown>) {
  const onSubmit = vi.fn();
  const form = createForm({
    initialValues: { title: "" },
    onSubmit: async () => {
      try {
        await beforeSubmit();
        onSubmit();
      } catch (error) {
        return { [FORM_ERROR]: error };
      }
    },
  });
  form.registerField("title", () => {}, { value: true });
  form.change("title", "Ново");
  return { form, onSubmit };
}

describe("a refused Save in TinaCMS", () => {
  it("still turns whatever beforeSubmit throws into the form error", () => {
    expect(tinaDist).toContain(
      "const valOverride = await ((_a = this.beforeSubmit) == null ? void 0 : _a.call(this, values));"
    );
    expect(tinaDist).toContain("return { [FORM_ERROR]: error };");
    // A real save re-initialises the form before submitting ends, so the menu
    // notice can tell it from a refusal by the form being pristine
    // (createSaveWatcher in tina/fields/menu-schedule.ts).
    expect(tinaDist).toMatch(
      /const response = await this\.onSubmit\(valOverride \|\| values, form, cb\);\s+form\.initialize\(values\);/
    );
    // The check that refuses to open a list row while the form is invalid.
    expect(tinaDist).toContain("if (state.invalid === true) {");
  });

  it("would leave the form invalid if the refusal were an Error", async () => {
    const { form } = tinaForm(async () => {
      throw new Error("Промените не са запазени.");
    });
    await form.submit();
    expect(form.getState().invalid).toBe(true);
  });

  it("stops the save, shows the reason and leaves the form usable", async () => {
    const error = vi.fn();
    const { form, onSubmit } = tinaForm(async () =>
      refuseSave({ alerts: { error } }, ["Първо.", "Второ."])
    );
    await form.submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith("Промените не са запазени. Първо. Второ.");
    const state = form.getState();
    expect(state.invalid).toBe(false);
    expect(state.submitError).toBeUndefined();
    // Her changes stay unsaved, so Save stays enabled.
    expect(state.dirty).toBe(true);
  });

  it("names a collection's own problems as a SaveRefusal", () => {
    expect(new SaveRefusal(["А.", "Б."]).message).toBe("А. Б.");
  });
});
