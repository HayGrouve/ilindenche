/**
 * The bulk photo upload (tina/fields/bulk-photos) wraps TinaCMS's own photo
 * list and media store. This test reads the installed TinaCMS bundles and
 * fails when an upgrade changes what it relies on.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const requireFromTina = createRequire(require.resolve("tinacms"));
const tinaDist = fs.readFileSync(require.resolve("tinacms"), "utf8");
const schemaToolsDist = fs.readFileSync(
  requireFromTina.resolve("@tinacms/schema-tools"),
  "utf8"
);

function expectIn(source: string, snippet: string) {
  expect(source.includes(snippet), `TinaCMS no longer contains: ${snippet}`).toBe(true);
}

describe("TinaCMS internals used by the bulk photo upload", () => {
  it("exports the list, button and CMS hook", () => {
    expectIn(tinaDist, "  GroupListField,\n");
    expectIn(tinaDist, "  Button$2 as Button,\n");
    expectIn(tinaDist, "  useCMS$1 as useCMS,\n");
  });

  it("lets ui.component replace an object list and passes it the form", () => {
    expectIn(schemaToolsDist, 'component: field.list ? "group-list" : "group",');
    expectIn(tinaDist, 'if (typeof field.component !== "string" && field.component !== null) {');
    expectIn(tinaDist, "form: form.finalForm,\n            tinaForm: form,");
  });

  it("the list reads itemProps and description from the field, and adds with mutators.push", () => {
    expectIn(tinaDist, "return field.itemProps(item);");
    expectIn(tinaDist, "description: field.description,");
    expectIn(tinaDist, "form.mutators.push(field.name, obj);");
  });

  it("image fields store store.parse(media) and upload with cms.media.persist", () => {
    expectIn(tinaDist, "cms.media.store.parse(item)");
    expectIn(tinaDist, "const media = await this.store.persist(files2);");
  });

  it("cms.media.persist still raises the English failure alert we bypass", () => {
    expectIn(tinaDist, '"media:upload:failure": (event) => {');
    expectIn(tinaDist, "Failed to upload file(s) ");
  });

  it("the primary button and busy classes we reuse", () => {
    expectIn(tinaDist, "primary: `shadow text-white bg-tina-orange-dark hover:bg-tina-orange");
    expectIn(tinaDist, "busy: `pointer-events-none opacity-70 cursor-wait`");
    expectIn(tinaDist, "...props,\n      ...inertProps,");
  });
});
