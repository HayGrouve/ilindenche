import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { greetingFor } from "../tina/admin/shell/greeting";
import {
  cloudConfigsToRemove,
  screensToRemove,
  tinaCloudUsersUrl,
} from "../tina/admin/shell/nav-cleanup";
import {
  collectionListHash,
  collectionNewHash,
  documentEditHash,
  hashPath,
  hashPathOfUrl,
  isDashboardHash,
  isNewDocumentPath,
  screenHash,
  START_HASH,
  tinaScreenSlug,
} from "../tina/admin/shell/routes";
import {
  findSingleDocument,
  singleDocumentFromResponse,
} from "../tina/admin/shell/single-documents";
import {
  closeNavAfterPick,
  closeOverlayNav,
  guardLogout,
  LOGOUT_BUTTON_SELECTOR,
  routeStartEntry,
} from "../tina/admin/shell/nav-narrow";
import { RELABEL_SKIPPED } from "../tina/admin/shell/relabel";
import {
  installShellPlugins,
  type ShellPluginState,
} from "../tina/admin/shell/plugins";
import { SHELL_CSS } from "../tina/admin/shell/styles";
import {
  collectionsUsedByTasks,
  FREQUENT_TASKS,
  RARE_TASKS,
  targetHash,
  type TaskTarget,
} from "../tina/admin/shell/tasks";
import {
  anyFormHasUnsavedChanges,
  formHasUnsavedChanges,
  installHistoryGuard,
  isEffectivelyEmpty,
  sameContent,
  UNSAVED_CHANGES_MESSAGE,
  type TinaFormLike,
} from "../tina/admin/shell/unsaved-changes";

const ROOT = path.resolve(__dirname, "..");

describe("admin routes", () => {
  it("builds Tina's hash routes", () => {
    expect(collectionListHash("menu")).toBe("#/collections/menu/~");
    expect(collectionNewHash("officialDocument")).toBe(
      "#/collections/new/officialDocument"
    );
    expect(documentEditHash("announcement", "banner.json")).toBe(
      "#/collections/edit/announcement/banner"
    );
    expect(documentEditHash("page", "sub/folder/doc.mdx")).toBe(
      "#/collections/edit/page/sub/folder/doc"
    );
  });

  it("slugs screen names like Tina, so Cyrillic names cannot be used", () => {
    expect(tinaScreenSlug("Media Manager")).toBe("media_manager");
    expect(tinaScreenSlug("nachalo")).toBe("nachalo");
    expect(tinaScreenSlug("Начало")).toBe("");
    expect(screenHash("Media Manager")).toBe("#/screens/media_manager");
    expect(START_HASH).toBe("#/screens/nachalo");
  });

  it("recognises Tina's dashboard route", () => {
    expect(isDashboardHash("")).toBe(true);
    expect(isDashboardHash("#")).toBe(true);
    expect(isDashboardHash("#/")).toBe(true);
    expect(isDashboardHash("#/?x=1")).toBe(true);
    expect(isDashboardHash(START_HASH)).toBe(false);
    expect(hashPath("#/collections/menu/~?sort=1")).toBe("/collections/menu/~");
    expect(
      hashPathOfUrl("#/collections/menu/~", "http://localhost/admin/index.html")
    ).toBe("/collections/menu/~");
    expect(hashPathOfUrl("", "http://localhost/admin/index.html#/x")).toBe("/x");
    expect(hashPathOfUrl(undefined, "http://localhost/")).toBeNull();
  });
});

describe("start screen tasks", () => {
  // Generated from tina/config.ts by `tinacms dev/build` and committed.
  const lock = JSON.parse(
    fs.readFileSync(path.join(ROOT, "tina/tina-lock.json"), "utf8")
  ) as {
    schema: {
      collections: {
        name: string;
        ui?: { allowedActions?: { create?: boolean; delete?: boolean } };
      }[];
    };
  };
  const collections = new Map(
    lock.schema.collections.map((collection) => [collection.name, collection])
  );
  const allTargets: TaskTarget[] = [...FREQUENT_TASKS, ...RARE_TASKS].flatMap(
    (task) => task.actions.map((action) => action.target)
  );

  it("only links to collections that exist", () => {
    for (const name of collectionsUsedByTasks()) {
      expect(collections.has(name), name).toBe(true);
    }
  });

  it("leads to every collection, so a new one is not forgotten", () => {
    expect(collectionsUsedByTasks().sort()).toEqual([...collections.keys()].sort());
  });

  it("offers 'new' only where Tina allows creating documents", () => {
    for (const target of allTargets) {
      if (target.kind !== "new") continue;
      const actions = collections.get(target.collection)?.ui?.allowedActions;
      expect(actions?.create, target.collection).not.toBe(false);
    }
  });

  it("opens a single document only for fixed one-document collections", () => {
    for (const target of allTargets) {
      if (target.kind !== "single") continue;
      const actions = collections.get(target.collection)?.ui?.allowedActions;
      expect(actions?.create, target.collection).toBe(false);
      expect(actions?.delete, target.collection).toBe(false);
    }
  });

  it("puts the weekly menu first and keeps every task one click away", () => {
    expect(FREQUENT_TASKS.map((task) => task.id)).toEqual([
      "menu",
      "event",
      "announcement",
      "documents",
      "albums",
      "media",
    ]);
    for (const task of FREQUENT_TASKS) {
      expect(task.actions.filter((action) => action.primary)).toHaveLength(1);
    }
  });

  it("turns targets into hash links", () => {
    expect(targetHash({ kind: "new", collection: "event" })).toBe(
      "#/collections/new/event"
    );
    expect(targetHash({ kind: "list", collection: "event" })).toBe(
      "#/collections/event/~"
    );
    expect(targetHash({ kind: "screen", screen: "Media Manager" })).toBe(
      "#/screens/media_manager"
    );
    // Until the file name is known the list is the fallback.
    expect(targetHash({ kind: "single", collection: "notice" })).toBe(
      "#/collections/notice/~"
    );
    expect(
      targetHash({ kind: "single", collection: "notice" }, { notice: ["top"] })
    ).toBe("#/collections/edit/notice/top");
  });

  it("links the editor guide in the repository", () => {
    expect(fs.existsSync(path.join(ROOT, "docs/CMS-GUIDE-BG.md"))).toBe(true);
  });
});

describe("single documents", () => {
  const edge = (breadcrumbs: unknown) => ({ node: { _sys: { breadcrumbs } } });

  it("reads the only document of a collection", () => {
    expect(
      singleDocumentFromResponse({
        collection: { documents: { edges: [edge(["notice"])] } },
      })
    ).toEqual(["notice"]);
    expect(
      singleDocumentFromResponse({
        data: { collection: { documents: { edges: [edge(["a", "b"])] } } },
      })
    ).toEqual(["a", "b"]);
  });

  it("gives up when there is no single document", () => {
    expect(singleDocumentFromResponse(undefined)).toBeUndefined();
    expect(
      singleDocumentFromResponse({ collection: { documents: { edges: [] } } })
    ).toBeUndefined();
    expect(
      singleDocumentFromResponse({
        collection: { documents: { edges: [edge(["a"]), edge(["b"])] } },
      })
    ).toBeUndefined();
    expect(
      singleDocumentFromResponse({
        collection: { documents: { edges: [edge([""])] } },
      })
    ).toBeUndefined();
  });

  it("asks Tina for the collection by name", async () => {
    const request = vi.fn(async () => ({
      collection: { documents: { edges: [edge(["x"])] } },
    }));
    await expect(findSingleDocument(request, "notice")).resolves.toEqual(["x"]);
    expect(request).toHaveBeenCalledWith(expect.stringContaining("collection("), {
      variables: { collection: "notice" },
    });
  });
});

describe("sidebar clean-up", () => {
  const cloud = [
    { name: "Project Config", link: { href: "https://app.tina.io/projects/abc/overview" } },
    { name: "User Management", link: { href: "https://app.tina.io/projects/abc/collaborators" } },
    { name: "Support", link: { href: "https://tina.io/docs/r/support" } },
    { name: "Our own", link: { href: "https://example.org" } },
  ];

  it("hides Tina's cloud links but keeps others", () => {
    expect(cloudConfigsToRemove(cloud).map((c) => c.name)).toEqual([
      "Project Config",
      "User Management",
      "Support",
    ]);
  });

  it("keeps the TinaCloud user management address for the start screen", () => {
    expect(tinaCloudUsersUrl(cloud)).toBe(
      "https://app.tina.io/projects/abc/collaborators"
    );
    expect(tinaCloudUsersUrl([])).toBeUndefined();
    expect(
      tinaCloudUsersUrl([{ name: "User Management", link: { href: "javascript:x" } }])
    ).toBeUndefined();
  });

  it("hides the media usage screen only", () => {
    expect(
      screensToRemove([
        { name: "Media Manager" },
        { name: "Media Usage" },
        { name: "nachalo" },
      ]).map((s) => s.name)
    ).toEqual(["Media Usage"]);
  });
});

describe("greeting", () => {
  it("follows the time of day", () => {
    expect(greetingFor(8)).toBe("Добро утро");
    expect(greetingFor(13)).toBe("Добър ден");
    expect(greetingFor(20)).toBe("Добър вечер");
    expect(greetingFor(1)).toBe("Добър вечер");
  });
});

describe("shell CSS", () => {
  it("points at the start screen route", () => {
    expect(SHELL_CSS).toContain(`a[href="${START_HASH}"]`);
  });
});

function form(
  state: {
    values?: Record<string, unknown>;
    initialValues?: Record<string, unknown>;
    submitting?: boolean;
  },
  crudType = "update"
): TinaFormLike {
  return { crudType, finalForm: { getState: () => state } };
}

describe("unsaved changes", () => {
  const emptyRichText = {
    type: "root",
    children: [
      { type: "p", id: "K4wtKeRpVb", children: [{ type: "text", text: "" }] },
    ],
  };
  const menu = () => ({
    weekLabel: "05.01 – 09.01.2099",
    breadNote: "Пълнозърнест хляб",
    days: [
      { dayKey: "mon", meals: { lunch: "Супа", snack: "" }, allergens: [1, 7] },
      { dayKey: "tue", meals: { lunch: "Боб", snack: "" }, allergens: [] },
    ],
  });

  it("knows what counts as nothing entered", () => {
    expect(isEffectivelyEmpty(undefined)).toBe(true);
    expect(isEffectivelyEmpty("  ")).toBe(true);
    expect(isEffectivelyEmpty([])).toBe(true);
    expect(isEffectivelyEmpty(emptyRichText)).toBe(true);
    expect(isEffectivelyEmpty("a")).toBe(false);
    expect(isEffectivelyEmpty(0)).toBe(false);
    expect(isEffectivelyEmpty(true)).toBe(false);
    expect(
      isEffectivelyEmpty({
        type: "root",
        children: [{ type: "p", children: [{ type: "text", text: "Здравейте" }] }],
      })
    ).toBe(false);
  });

  it("compares values deeply", () => {
    expect(sameContent(menu(), menu())).toBe(true);
    const changed = menu();
    changed.days[1]!.meals.lunch = "Леща";
    expect(sameContent(menu(), changed)).toBe(false);
    const reordered = menu();
    reordered.days.reverse();
    expect(sameContent(menu(), reordered)).toBe(false);
    const extraDay = menu();
    extraDay.days.push({ dayKey: "wed", meals: { lunch: "Ориз", snack: "" }, allergens: [] });
    expect(sameContent(menu(), extraDay)).toBe(false);
    // Empty shapes are the same as missing values.
    expect(sameContent({ a: undefined, b: [] }, { a: "", c: null })).toBe(true);
    expect(sameContent({ filename: "a" }, { filename: "b" }, new Set(["filename"]))).toBe(
      true
    );
  });

  const savedBody = () => ({
    type: "root",
    children: [
      { type: "h2", children: [{ type: "text", text: "Ден на водата" }] },
      {
        type: "p",
        children: [
          { type: "text", text: "Вижте " },
          { type: "a", url: "https://example.org", children: [{ type: "text", text: "снимките" }] },
          { type: "text", text: "." },
        ],
      },
    ],
  });

  it("ignores what the rich-text editor adds when it is only clicked into", () => {
    const clicked = savedBody() as ReturnType<typeof savedBody> & {
      children: Record<string, unknown>[];
    };
    clicked.children[0]!.id = 1797879148818;
    clicked.children[1]!.id = 1797879148818;
    // Empty leaves around the link and at the end of a block.
    (clicked.children[1]!.children as unknown[]).unshift({ type: "text", text: "" });
    (clicked.children[0]!.children as unknown[]).push({ text: "" });
    expect(sameContent(savedBody(), clicked)).toBe(true);
    expect(
      formHasUnsavedChanges(
        form({ initialValues: { title: "Т", body: savedBody() }, values: { title: "Т", body: clicked } })
      )
    ).toBe(false);
  });

  it("still flags real rich-text edits", () => {
    const typed = savedBody();
    typed.children[0]!.children[0]!.text = "Ден на водата!";
    expect(sameContent(savedBody(), typed)).toBe(false);
    const bold = savedBody() as { children: { children: Record<string, unknown>[] }[] };
    bold.children[0]!.children[0]!.bold = true;
    expect(sameContent(savedBody(), bold)).toBe(false);
    const extraParagraph = savedBody();
    extraParagraph.children.push({
      type: "p",
      children: [{ type: "text", text: "Нов ред" }],
    });
    expect(sameContent(savedBody(), extraParagraph)).toBe(false);
    const relinked = savedBody() as { children: { children: Record<string, unknown>[] }[] };
    relinked.children[1]!.children[1]!.url = "https://example.com";
    expect(sameContent(savedBody(), relinked)).toBe(false);
  });

  it("keeps id as content outside rich text", () => {
    expect(sameContent({ staff: [{ id: 1, name: "А" }] }, { staff: [{ id: 2, name: "А" }] })).toBe(
      false
    );
  });

  it("flags an edited field", () => {
    expect(
      formHasUnsavedChanges(
        form({ initialValues: { title: "Меню" }, values: { title: "Меню 2" } })
      )
    ).toBe(true);
  });

  it("flags an edit deep inside a list item (a day of the menu)", () => {
    // While a day's panel is open, final-form's dirty flags miss the edit:
    // only the value tree shows it.
    const edited = menu();
    edited.days[0]!.meals.lunch = "Супа топчета";
    expect(formHasUnsavedChanges(form({ initialValues: menu(), values: edited }))).toBe(
      true
    );
    const removedAllergen = menu();
    removedAllergen.days[0]!.allergens = [1];
    expect(
      formHasUnsavedChanges(form({ initialValues: menu(), values: removedAllergen }))
    ).toBe(true);
  });

  it("does not flag an untouched document", () => {
    expect(formHasUnsavedChanges(form({ initialValues: menu(), values: menu() }))).toBe(
      false
    );
  });

  it("ignores what Tina fills in on a new, untouched form", () => {
    expect(
      formHasUnsavedChanges(
        form(
          {
            initialValues: { _template: "event", date: "2026-12-21" },
            values: {
              _template: "event",
              date: "2026-12-21",
              body: emptyRichText,
              filename: "2026-12-21-sabitie",
            },
          },
          "create"
        )
      )
    ).toBe(false);
  });

  it("compares a new form with its defaults, not with empty", () => {
    const defaults = { ...menu(), _template: "menu" };
    expect(
      formHasUnsavedChanges(
        form({ initialValues: defaults, values: { ...menu(), _template: "menu", filename: "2099-01-05" } }, "create")
      )
    ).toBe(false);
    const changed = { ...menu(), _template: "menu", breadNote: "Добруджа" };
    expect(formHasUnsavedChanges(form({ initialValues: defaults, values: changed }, "create"))).toBe(
      true
    );
  });

  it("flags a new form once something is typed", () => {
    expect(
      formHasUnsavedChanges(
        form(
          { initialValues: {}, values: { name: "Група", filename: "grupa" } },
          "create"
        )
      )
    ).toBe(true);
  });

  it("does not flag a field typed in and cleared again", () => {
    expect(
      formHasUnsavedChanges(form({ initialValues: {}, values: { motto: "" } }))
    ).toBe(false);
  });

  it("does not ask while saving or after a save", () => {
    expect(
      formHasUnsavedChanges(
        form({ submitting: true, initialValues: {}, values: { title: "x" } })
      )
    ).toBe(false);
    // Tina re-initialises the form with the saved values.
    const saved = menu();
    expect(formHasUnsavedChanges(form({ initialValues: saved, values: saved }))).toBe(false);
  });

  it("checks every open form", () => {
    const clean = { tinaForm: form({ initialValues: { a: "x" }, values: { a: "x" } }) };
    const dirty = { tinaForm: form({ initialValues: {}, values: { a: "x" } }) };
    expect(anyFormHasUnsavedChanges(undefined)).toBe(false);
    expect(anyFormHasUnsavedChanges([clean])).toBe(false);
    expect(anyFormHasUnsavedChanges([clean, dirty])).toBe(true);
  });
});

type Listener = (event: Event) => void;

/** Minimal window with a hash-routed history, as react-router uses it. */
function fakeWindow(startUrl: string) {
  let url = new URL(startUrl);
  const entries: { url: string; state: unknown }[] = [{ url: url.href, state: null }];
  let index = 0;
  const listeners: { type: string; fn: Listener; capture: boolean }[] = [];
  const history = {
    get state() {
      return entries[index]?.state;
    },
    pushState(state: unknown, _unused: string, next?: string | URL | null) {
      url = new URL(String(next || url.href), url);
      entries.splice(index + 1);
      entries.push({ url: url.href, state });
      index = entries.length - 1;
    },
    replaceState(state: unknown, _unused: string, next?: string | URL | null) {
      url = new URL(String(next || url.href), url);
      entries[index] = { url: url.href, state };
    },
  };
  const win = {
    history,
    location: {
      get href() {
        return url.href;
      },
      get hash() {
        return url.hash;
      },
      get origin() {
        return url.origin;
      },
      get pathname() {
        return url.pathname;
      },
    },
    addEventListener(type: string, fn: Listener, capture?: boolean) {
      listeners.push({ type, fn, capture: !!capture });
    },
    removeEventListener(type: string, fn: Listener, capture?: boolean) {
      const at = listeners.findIndex(
        (l) => l.type === type && l.fn === fn && l.capture === !!capture
      );
      if (at >= 0) listeners.splice(at, 1);
    },
  };
  /** Browser back button: move in history, then fire popstate. */
  const back = () => {
    index -= 1;
    url = new URL(entries[index]!.url);
    let stopped = false;
    const event = {
      state: entries[index]!.state,
      stopImmediatePropagation: () => {
        stopped = true;
      },
    } as unknown as Event;
    const ordered = [
      ...listeners.filter((l) => l.type === "popstate" && l.capture),
      ...listeners.filter((l) => l.type === "popstate" && !l.capture),
    ];
    const reached: Listener[] = [];
    for (const l of ordered) {
      if (stopped) break;
      reached.push(l.fn);
      l.fn(event);
    }
    return { stopped, reached };
  };
  const fire = (type: string) => {
    const event = {
      defaultPrevented: false,
      returnValue: "",
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    listeners
      .filter((l) => l.type === type)
      .forEach((l) => l.fn(event as unknown as Event));
    return event;
  };
  return { win: win as unknown as Window, back, fire, listeners };
}

describe("history guard", () => {
  const ADMIN = "http://localhost/admin/index.html";

  function setup(dirty: boolean, answer: boolean) {
    const fake = fakeWindow(`${ADMIN}#/collections/edit/menu/2026-12-21`);
    const state = { dirty };
    const confirmLeave = vi.fn(() => answer);
    const { uninstall, confirmLeavingPage } = installHistoryGuard(fake.win, {
      hasUnsavedChanges: () => state.dirty,
      confirmLeave,
      rewriteUrl: (url) =>
        typeof url === "string" && url === "#/" ? START_HASH : url,
    });
    return { ...fake, state, confirmLeave, uninstall, confirmLeavingPage };
  }

  it("lets a clean form go without asking", () => {
    const { win, confirmLeave } = setup(false, false);
    win.history.pushState({}, "", "#/collections/menu/~");
    expect(win.location.hash).toBe("#/collections/menu/~");
    expect(confirmLeave).not.toHaveBeenCalled();
  });

  it("asks in Bulgarian and stays when the answer is no", () => {
    const { win, confirmLeave } = setup(true, false);
    win.history.pushState({}, "", "#/collections/menu/~");
    expect(confirmLeave).toHaveBeenCalledWith(UNSAVED_CHANGES_MESSAGE);
    expect(UNSAVED_CHANGES_MESSAGE).toBe(
      "Имате незапазени промени. Искате ли да излезете, без да ги запазите?"
    );
    expect(win.location.hash).toBe("#/collections/edit/menu/2026-12-21");
  });

  it("leaves when the answer is yes, and asks only once for that step", () => {
    const { win, confirmLeave } = setup(true, true);
    win.history.pushState({}, "", "#/collections/menu/~");
    win.history.replaceState({}, "", "#/collections/menu/~/sub");
    expect(win.location.hash).toBe("#/collections/menu/~/sub");
    expect(confirmLeave).toHaveBeenCalledTimes(1);
  });

  it("does not ask for changes within the same screen", () => {
    const { win, confirmLeave } = setup(true, false);
    // react-router passes "" for "this URL" when it stores its index.
    win.history.replaceState({ idx: 1 }, "");
    expect(win.location.hash).toBe("#/collections/edit/menu/2026-12-21");
    win.history.pushState({}, "", "#/collections/edit/menu/2026-12-21?x=1");
    expect(confirmLeave).not.toHaveBeenCalled();
  });

  it("keeps the router from seeing a cancelled back step", () => {
    const fake = fakeWindow(`${ADMIN}#/collections/menu/~`);
    const routerListener = vi.fn();
    fake.win.addEventListener("popstate", routerListener);
    const confirmLeave = vi.fn(() => false);
    fake.win.history.pushState({ idx: 1 }, "", "#/collections/edit/menu/x");
    installHistoryGuard(fake.win, {
      hasUnsavedChanges: () => true,
      confirmLeave,
    });
    const { stopped } = fake.back();
    expect(confirmLeave).toHaveBeenCalledTimes(1);
    expect(stopped).toBe(true);
    expect(routerListener).not.toHaveBeenCalled();
    expect(fake.win.location.hash).toBe("#/collections/edit/menu/x");
    expect(fake.win.history.state).toEqual({ idx: 1 });
  });

  it("lets a back step through when nothing is unsaved", () => {
    const fake = fakeWindow(`${ADMIN}#/collections/menu/~`);
    const routerListener = vi.fn();
    fake.win.addEventListener("popstate", routerListener);
    fake.win.history.pushState({ idx: 1 }, "", "#/collections/edit/menu/x");
    installHistoryGuard(fake.win, {
      hasUnsavedChanges: () => false,
      confirmLeave: () => false,
    });
    fake.back();
    expect(routerListener).toHaveBeenCalledTimes(1);
    expect(fake.win.location.hash).toBe("#/collections/menu/~");
  });

  it("reports each navigation", () => {
    const fake = fakeWindow(`${ADMIN}#/collections/menu/~`);
    const onNavigated = vi.fn();
    installHistoryGuard(fake.win, {
      hasUnsavedChanges: () => false,
      confirmLeave: () => true,
      onNavigated,
    });
    fake.win.history.pushState({}, "", "#/collections/new/menu");
    expect(onNavigated).toHaveBeenLastCalledWith(`${ADMIN}#/collections/new/menu`);
    fake.back();
    expect(onNavigated).toHaveBeenLastCalledWith(`${ADMIN}#/collections/menu/~`);
  });

  it("sends Tina's dashboard to the start screen", () => {
    const { win } = setup(false, true);
    win.history.pushState({}, "", "#/");
    expect(win.location.hash).toBe(START_HASH);
  });

  it("warns before the tab is closed with unsaved edits", () => {
    const { fire, state } = setup(true, true);
    expect(fire("beforeunload").defaultPrevented).toBe(true);
    state.dirty = false;
    expect(fire("beforeunload").defaultPrevented).toBe(false);
  });

  it("asks before Log Out, which leaves without a URL change", () => {
    const stay = setup(true, false);
    expect(stay.confirmLeavingPage()).toBe(false);
    expect(stay.confirmLeave).toHaveBeenCalledWith(UNSAVED_CHANGES_MESSAGE);
    expect(stay.fire("beforeunload").defaultPrevented).toBe(true);

    const leave = setup(true, true);
    expect(leave.confirmLeavingPage()).toBe(true);
    // No second, browser-worded prompt for the reload that follows.
    expect(leave.fire("beforeunload").defaultPrevented).toBe(false);

    const clean = setup(false, false);
    expect(clean.confirmLeavingPage()).toBe(true);
    expect(clean.confirmLeave).not.toHaveBeenCalled();
  });

  it("can be removed again", () => {
    const { win, uninstall, listeners, confirmLeave } = setup(true, false);
    uninstall();
    win.history.pushState({}, "", "#/collections/menu/~");
    expect(win.location.hash).toBe("#/collections/menu/~");
    expect(confirmLeave).not.toHaveBeenCalled();
    expect(listeners).toHaveLength(0);
  });
});

describe("installing the shell plugins", () => {
  function fakePlugins() {
    const list: { __type: string; name: string; [key: string]: unknown }[] = [
      { __type: "screen", name: "Media Manager" },
      { __type: "screen", name: "Media Usage" },
      {
        __type: "cloud-config",
        name: "User Management",
        link: { href: "https://app.tina.io/projects/abc/collaborators" },
      },
      { __type: "cloud-config", name: "Support", link: { href: "https://tina.io" } },
    ];
    return {
      list,
      getType: (type: string) => ({ all: () => list.filter((p) => p.__type === type) }),
      add: (plugin: (typeof list)[number]) => void list.push(plugin),
      remove: (plugin: (typeof list)[number]) => void list.splice(list.indexOf(plugin), 1),
    };
  }

  it("is safe to run twice and keeps the TinaCloud users link", () => {
    const plugins = fakePlugins();
    const state: ShellPluginState = {};
    installShellPlugins(plugins, { layout: "fullscreen" }, state);
    installShellPlugins(plugins, { layout: "fullscreen" }, state);
    expect(state.usersUrl).toBe("https://app.tina.io/projects/abc/collaborators");
    expect(plugins.list.map((p) => p.name)).toEqual(["Media Manager", "nachalo"]);
  });

  it("adds the start screen to a second CMS as well", () => {
    const state: ShellPluginState = {};
    installShellPlugins(fakePlugins(), {}, state);
    const second = fakePlugins();
    installShellPlugins(second, {}, state);
    expect(second.list.filter((p) => p.name === "nachalo")).toHaveLength(1);
  });
});

describe("narrow-screen nav", () => {
  function setup(width: number, hidden = false) {
    const close = { click: vi.fn() };
    const nav = {
      isConnected: true,
      classList: { contains: (name: string) => name === "hidden" && hidden },
      closest: () => nav,
      querySelector: () => close,
    };
    const link = { closest: (selector: string) => (selector === "a[href]" ? link : nav) };
    let handler: ((event: Event) => void) | undefined;
    const doc = {
      addEventListener: (_type: string, fn: (event: Event) => void) => {
        handler = fn;
      },
      removeEventListener: vi.fn(),
    };
    const win = {
      innerWidth: width,
      setTimeout: (fn: () => void) => {
        fn();
        return 0;
      },
    };
    closeNavAfterPick(doc as unknown as Document, win as unknown as Window, {
      navSelector: "nav",
      desktopMinWidth: 1024,
    });
    handler?.({ target: link } as unknown as Event);
    return close;
  }

  it("closes the nav after an entry is picked on a phone", () => {
    expect(setup(390).click).toHaveBeenCalledTimes(1);
  });

  it("leaves the always-open desktop nav alone", () => {
    expect(setup(1280).click).not.toHaveBeenCalled();
  });

  it("does nothing when the nav is already closed", () => {
    expect(setup(390, true).click).not.toHaveBeenCalled();
  });
});

describe("Начало in the editing panel's menu", () => {
  function setup(target: { closest(selector: string): unknown }) {
    let handler: ((event: Event) => void) | undefined;
    const doc = {
      addEventListener: (_type: string, fn: (event: Event) => void) => {
        handler = fn;
      },
      removeEventListener: vi.fn(),
    };
    const win = { location: { hash: "#/collections/menu/~" } };
    routeStartEntry(doc as unknown as Document, win, {
      navSelector: "nav",
      buttonSelector: 'button[value="nachalo"]',
      startHash: START_HASH,
    });
    const event = {
      target,
      preventDefault: vi.fn(),
      stopImmediatePropagation: vi.fn(),
    };
    handler?.(event as unknown as Event);
    return { win, event };
  }

  it("goes to the start screen's route and closes the menu", () => {
    const close = { click: vi.fn() };
    const nav = { querySelector: () => close, closest: () => null };
    const button = { closest: (s: string) => (s === "nav" ? nav : null) };
    const target = { closest: (s: string) => (s.startsWith("button") ? button : null) };
    const { win, event } = setup(target);
    expect(win.location.hash).toBe(START_HASH);
    // Tina's own handler (open the screen in a modal) must not run.
    expect(event.stopImmediatePropagation).toHaveBeenCalled();
    expect(close.click).toHaveBeenCalledTimes(1);
  });

  it("leaves other clicks alone", () => {
    const { win, event } = setup({ closest: () => null });
    expect(win.location.hash).toBe("#/collections/menu/~");
    expect(event.stopImmediatePropagation).not.toHaveBeenCalled();
  });
});

describe("„Изход“ with unsaved changes", () => {
  function setup(target: unknown, leave: boolean) {
    let handler: ((event: Event) => void) | undefined;
    const doc = {
      addEventListener: (_type: string, fn: (event: Event) => void) => {
        handler = fn;
      },
      removeEventListener: vi.fn(),
    };
    const confirmLeavingPage = vi.fn(() => leave);
    guardLogout(doc as unknown as Document, { navSelector: "nav", confirmLeavingPage });
    const event = { target, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
    handler?.(event as unknown as Event);
    return { event, confirmLeavingPage };
  }
  const nav = {};
  const logout = { closest: (s: string) => (s === "nav" ? nav : null) };
  const icon = { closest: (s: string) => (s === LOGOUT_BUTTON_SELECTOR ? logout : null) };

  it("stops Tina's log out when she wants to stay", () => {
    const { event, confirmLeavingPage } = setup(icon, false);
    expect(confirmLeavingPage).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.stopImmediatePropagation).toHaveBeenCalled();
  });

  it("lets Tina log out when she agrees (or nothing is unsaved)", () => {
    const { event } = setup(icon, true);
    expect(event.stopImmediatePropagation).not.toHaveBeenCalled();
  });

  it("ignores other clicks", () => {
    const { confirmLeavingPage } = setup({ closest: () => null }, false);
    expect(confirmLeavingPage).not.toHaveBeenCalled();
  });
});

describe("closing the narrow nav from outside", () => {
  function setup(width: number, open = true) {
    const close = { click: vi.fn() };
    const backdrop = { click: vi.fn() };
    const nav = {
      querySelector: () => close,
      getBoundingClientRect: () => ({ right: 320 }),
    };
    const handlers: Record<string, (event: Event) => void> = {};
    const doc = {
      addEventListener: (type: string, fn: (event: Event) => void) => {
        handlers[type] = fn;
      },
      removeEventListener: vi.fn(),
      querySelector: (s: string) => (s === "#backdrop" ? backdrop : open ? nav : null),
    };
    closeOverlayNav(doc as unknown as Document, { innerWidth: width }, {
      navSelector: "nav",
      desktopMinWidth: 1024,
      panelMenuBackdropSelector: "#backdrop",
    });
    const click = (target: unknown, clientX: number) => {
      const event = { target, clientX, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
      handlers.click(event as unknown as Event);
      return event;
    };
    const key = (k: string) => handlers.keydown({ key: k } as unknown as Event);
    return { nav, close, backdrop, click, key };
  }

  it("closes on a click on the dimmed backdrop", () => {
    const t = setup(390);
    const event = t.click(t.nav, 360);
    expect(t.close.click).toHaveBeenCalledTimes(1);
    expect(event.stopImmediatePropagation).toHaveBeenCalled();
  });

  it("keeps clicks inside the nav", () => {
    const t = setup(390);
    t.click(t.nav, 100);
    t.click({}, 360);
    expect(t.close.click).not.toHaveBeenCalled();
  });

  it("closes on Escape, also the editing panel's menu", () => {
    const t = setup(390);
    t.key("Escape");
    expect(t.close.click).toHaveBeenCalledTimes(1);
    expect(t.backdrop.click).toHaveBeenCalledTimes(1);
    t.key("Enter");
    expect(t.close.click).toHaveBeenCalledTimes(1);
  });

  it("leaves the desktop sidebar open", () => {
    const t = setup(1280);
    t.click(t.nav, 360);
    t.key("Escape");
    expect(t.close.click).not.toHaveBeenCalled();
  });
});

describe("new-document routes", () => {
  it("recognises Tina's new and duplicate forms", () => {
    expect(isNewDocumentPath("/collections/new/event")).toBe(true);
    expect(isNewDocumentPath("/collections/duplicate/menu/~/2026-12-21")).toBe(true);
    expect(isNewDocumentPath("/collections/edit/event/x")).toBe(false);
    expect(isNewDocumentPath(null)).toBe(false);
  });
});

describe("start screen relabelling", () => {
  it("never touches what the editor writes", () => {
    for (const selector of ["[contenteditable]", "[data-slate-editor]", "input", "textarea"]) {
      expect(RELABEL_SKIPPED).toContain(selector);
    }
  });
});
