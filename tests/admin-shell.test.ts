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
  screenHash,
  START_HASH,
  tinaScreenSlug,
} from "../tina/admin/shell/routes";
import {
  findSingleDocument,
  singleDocumentFromResponse,
} from "../tina/admin/shell/single-documents";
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
  isBlankValue,
  UNSAVED_CHANGES_MESSAGE,
  valueAtPath,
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
    dirtyFields?: Record<string, boolean>;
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

  it("knows what counts as nothing entered", () => {
    expect(isBlankValue(undefined)).toBe(true);
    expect(isBlankValue("  ")).toBe(true);
    expect(isBlankValue([])).toBe(true);
    expect(isBlankValue(emptyRichText)).toBe(true);
    expect(isBlankValue("a")).toBe(false);
    expect(isBlankValue(0)).toBe(false);
    expect(isBlankValue(true)).toBe(false);
    expect(
      isBlankValue({
        type: "root",
        children: [{ type: "p", children: [{ type: "text", text: "Здравейте" }] }],
      })
    ).toBe(false);
  });

  it("reads nested field values", () => {
    const values = { days: [{ meals: { lunch: "супа" } }] };
    expect(valueAtPath(values, "days.0.meals.lunch")).toBe("супа");
    expect(valueAtPath(values, "days[0].meals.lunch")).toBe("супа");
    expect(valueAtPath(values, "days.3.meals")).toBeUndefined();
  });

  it("flags an edited field", () => {
    expect(
      formHasUnsavedChanges(
        form({
          dirtyFields: { title: true },
          initialValues: { title: "Меню" },
          values: { title: "Меню 2" },
        })
      )
    ).toBe(true);
  });

  it("ignores what Tina fills in on a new, untouched form", () => {
    expect(
      formHasUnsavedChanges(
        form(
          {
            dirtyFields: { body: true, filename: true },
            initialValues: {},
            values: { body: emptyRichText, filename: "2026-12-21-sabitie" },
          },
          "create"
        )
      )
    ).toBe(false);
  });

  it("flags a new form once something is typed", () => {
    expect(
      formHasUnsavedChanges(
        form(
          {
            dirtyFields: { name: true, filename: true },
            initialValues: {},
            values: { name: "Група", filename: "grupa" },
          },
          "create"
        )
      )
    ).toBe(true);
  });

  it("does not ask while saving or after a save", () => {
    expect(
      formHasUnsavedChanges(
        form({
          submitting: true,
          dirtyFields: { title: true },
          values: { title: "x" },
        })
      )
    ).toBe(false);
    // Tina re-initialises the form with the saved values: nothing dirty.
    expect(formHasUnsavedChanges(form({ dirtyFields: {} }))).toBe(false);
    expect(
      formHasUnsavedChanges(form({ dirtyFields: { title: false } }))
    ).toBe(false);
  });

  it("checks every open form", () => {
    const clean = { tinaForm: form({ dirtyFields: {} }) };
    const dirty = {
      tinaForm: form({ dirtyFields: { a: true }, values: { a: "x" } }),
    };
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
    const uninstall = installHistoryGuard(fake.win, {
      hasUnsavedChanges: () => state.dirty,
      confirmLeave,
      rewriteUrl: (url) =>
        typeof url === "string" && url === "#/" ? START_HASH : url,
    });
    return { ...fake, state, confirmLeave, uninstall };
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
      "Имате незапазени промени. Да ги изоставите ли?"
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

  it("can be removed again", () => {
    const { win, uninstall, listeners, confirmLeave } = setup(true, false);
    uninstall();
    win.history.pushState({}, "", "#/collections/menu/~");
    expect(win.location.hash).toBe("#/collections/menu/~");
    expect(confirmLeave).not.toHaveBeenCalled();
    expect(listeners).toHaveLength(0);
  });
});
