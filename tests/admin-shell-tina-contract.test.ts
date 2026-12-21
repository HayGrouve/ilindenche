/**
 * The editor shell (tina/admin/shell) leans on TinaCMS internals that have no
 * public API: hash routes, the sidebar markup, plugin names and the form
 * registry. This test reads the installed TinaCMS bundle and fails when an
 * upgrade changes one of them, so the shell is fixed before it breaks.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const tinaDist = fs.readFileSync(
  path.resolve(__dirname, "../node_modules/tinacms/dist/index.js"),
  "utf8"
);

function expectInTina(snippet: string) {
  expect(tinaDist.includes(snippet), `TinaCMS no longer contains: ${snippet}`).toBe(
    true
  );
}

describe("TinaCMS internals used by the editor shell", () => {
  it("hash routes (routes.ts)", () => {
    expectInTina('path: "collections/new/:collectionName"');
    expectInTina('path: "collections/edit/:collectionName/*"');
    expectInTina('path: "collections/:collectionName/*"');
    expectInTina('path: "screens/:screenName"');
    expectInTina("to: `/collections/${collection.name}/~`");
    expectInTina('["collections", "edit", collection.name, ...pathToDoc]');
    expectInTina("HashRouter");
  });

  it("screen names become routes through slugify (routes.ts)", () => {
    expectInTina(
      'text.toString().toLowerCase().trim().replace(/[^\\w\\s-]/g, "").replace(/[\\s_-]+/g, "_").replace(/^-+|-+$/g, "")'
    );
    expectInTina("to: `/screens/${slugify(view.name)}`");
    expectInTina("slugify(name2) === screenName");
    expectInTina('const category = screen.navCategory || "Site";');
  });

  it("plugins removed from or reused in the sidebar (nav-cleanup.ts, tasks.ts)", () => {
    expectInTina('name: "Media Usage"');
    expectInTina('name: "Media Manager"');
    for (const name of ["Project Config", "User Management", "Support", "Setup Cloud"]) {
      expectInTina(`name: "${name}"`);
    }
    expectInTina("/collaborators`");
    expectInTina("optOutOfUpdateCheck");
    expectInTina('href: "https://tina.io/whats-new/tinacms/"');
    expectInTina('href: "https://tina.io/docs/r/content-modelling-collections"');
  });

  it("sidebar and page markup (styles.ts)", () => {
    expectInTina("NavProvider, { defaultOpen: false }");
    expectInTina('className: "flex items-stretch h-dvh overflow-hidden"');
    expectInTina('className: "w-full relative"');
    expectInTina(
      "`relative z-30 flex flex-col bg-white border-r border-gray-200 w-96 h-full ${className}`"
    );
    expectInTina('menuIsOpen ? "" : "hidden"');
    expectInTina('NavMenuTrigger, { className: "ml-2" }');
    expectInTina('"div", { className: "py-2 w-full" }');
    expectInTina('"div", { className: "flex items-center gap-4" }');
    expectInTina("className: `xl:hidden pl-6 py-5 border-b border-gray-200 bg-white`");
    expectInTina('className: "w-full overflow-x-auto shadow-md rounded-md"');
    expectInTina('"table", { className: "table-auto shadow bg-white');
    expectInTina('"Extension"), /* @__PURE__ */ React__default.createElement("th", { className: tableHeadingCellStyle }, "Template")');
  });

  it("the editing panel's menu, a second Nav (styles.ts, nav-narrow.ts)", () => {
    expectInTina('className: "fixed left-0 top-0 z-overlay h-full"');
    expectInTina("menuIsOpen: true,");
    expectInTina("setActiveView(view);");
    // Screens are buttons there, with the screen name as their value.
    expectInTina("value: view.name,");
    expectInTina("RenderNavSite: ({ view }) => /* @__PURE__ */ React.createElement(\n            SidebarSiteLink,");
  });

  it("media library preview panel (styles.ts)", () => {
    expectInTina(
      "`shrink-0 h-full flex flex-col items-start gap-3 overflow-y-auto bg-white border-l"
    );
    expectInTina('className: "w-full max-h-[75%]"');
    expectInTina('className: "shrink-0 w-full flex flex-col justify-end items-start"');
  });

  it("form status dot (styles.ts)", () => {
    expectInTina('role: "img",\n      "aria-label": label,\n      className: cn("w-3 h-3 fill-current", pristineClass)');
    expectInTina('path: "collections/duplicate/:collectionName/*"');
  });

  it("form registry and save flow (unsaved-changes.ts)", () => {
    expectInTina("cms.dispatch = dispatch;\n  cms.state = state;");
    expectInTina("{ ...state, forms: [...state.forms, { tinaForm: action.value }] }");
    expectInTina("form.initialize(values);");
    expectInTina('crudType: "create"');
    // After "Create", Tina navigates to the list only after the save, when
    // the form has been re-initialised and is clean again.
    expectInTina("setTimeout(() => {\n            navigate(");
  });

  it("„Изход“, the Site heading and the menu backdrop (nav-narrow.ts, styles.ts)", () => {
    // Log Out logs out first and reloads afterwards, hence the click guard.
    expectInTina("await ((_d = cms.api.tina) == null ? void 0 : _d.authProvider.logout());");
    expectInTina("window.location.href = new URL(window.location.href).pathname;");
    expectInTina('React.createElement(LogOut, { className: "w-6 h-auto mr-2" }), " Log Out")');
    expectInTina("OctagonAlert, Menu, FilePlus, LogOut,");
    // The "Site" heading right before the list holding the Media Manager.
    expectInTina('"h4", { className: "uppercase font-sans font-bold text-sm mb-3 mt-8 text-gray-700" }, "Site"), /* @__PURE__ */ React.createElement("ul"');
    // The ✕ in the nav header toggles; the panel menu's backdrop only closes.
    expectInTina('className: "fixed inset-0 z-menu"');
    expectInTina("setMenuIsOpen(false);\n          },\n          className: \"w-full h-full bg-gradient-to-br");
  });
});
