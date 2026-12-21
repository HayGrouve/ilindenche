/**
 * The list settings (tina/admin/lists) and the menu form lean on TinaCMS
 * internals with no public API. This test reads the installed TinaCMS bundle
 * and fails when an upgrade changes one of them.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LIST_SORT_STORAGE_PREFIX, sortKeyValue } from "../tina/admin/lists";

const tinaDist = fs.readFileSync(
  path.resolve(__dirname, "../node_modules/tinacms/dist/index.js"),
  "utf8"
);

function expectInTina(snippet: string) {
  expect(tinaDist.includes(snippet), `TinaCMS no longer contains: ${snippet}`).toBe(
    true
  );
}

describe("TinaCMS internals used by the list settings", () => {
  it("keeps the list order in localStorage under our key", () => {
    expectInTina(`const LOCAL_STORAGE_KEY = "${LIST_SORT_STORAGE_PREFIX}";`);
    expectInTina("window.localStorage.getItem(`${LOCAL_STORAGE_KEY}.${collectionName}`)");
  });

  it("writes sort keys as JSON {name, order} like ours", () => {
    expect(sortKeyValue("date")).toBe('{"name":"date","order":"desc"}');
    expectInTina(`value: JSON.stringify({
                    name: x.name,
                    order: "desc"
                  })`);
    expectInTina('name: "sort",');
    // „Default“ (hidden in the dated lists by its empty name).
    expectInTina(`label: "Default",
                value: JSON.stringify({
                  order: "asc",
                  name: ""
                })`);
  });

  it("marks the row action Rename as renameOverflowButton", () => {
    expectInTina('"data-test": `${toolbarItem.name}OverflowButton`');
    expectInTina('name: "rename",');
  });

  it("shows a reference option through ui.optionComponent", () => {
    expectInTina("field.optionComponent(_values, node._internalSys)");
  });

  it("re-initialises a form with final-form's initialize", () => {
    expectInTina("this.finalForm.initialize(initialValues)");
  });
});
