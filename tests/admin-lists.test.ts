import { afterEach, describe, expect, it, vi } from "vitest";

const loadSavedMenus = vi.fn<(cms: unknown) => Promise<unknown[]>>(async () => []);
vi.mock("../tina/fields/menu-schedule", () => ({
  loadSavedMenus: (cms: unknown) => loadSavedMenus(cms),
}));

import {
  applyNewestFirstDefaults,
  HIDE_UNSORTABLE_CSS,
  installListSettings,
  isMenuRoute,
  LIST_SORT_STORAGE_PREFIX,
  sortKeyValue,
} from "../tina/admin/lists";
import type { TinaCMS } from "tinacms";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
}

const key = (collection: string) => `${LIST_SORT_STORAGE_PREFIX}.${collection}`;

describe("applyNewestFirstDefaults", () => {
  it("sorts menus, events, documents and albums newest first by default", () => {
    const storage = memoryStorage();
    applyNewestFirstDefaults(storage);
    expect(storage.data.get(key("menu"))).toBe('{"name":"weekStart","order":"desc"}');
    expect(storage.data.get(key("event"))).toBe('{"name":"date","order":"desc"}');
    expect(storage.data.get(key("officialDocument"))).toBe(
      '{"name":"publishedDate","order":"desc"}'
    );
    expect(storage.data.get(key("album"))).toBe('{"name":"date","order":"desc"}');
    expect(storage.data.has(key("group"))).toBe(false);
  });

  it("replaces Tina's title-text „Default“ but keeps an order she picked", () => {
    const picked = JSON.stringify({ name: "title", order: "asc" });
    const storage = memoryStorage({
      [key("menu")]: JSON.stringify({ order: "asc", name: "" }),
      [key("event")]: picked,
      [key("album")]: "not json",
    });
    applyNewestFirstDefaults(storage);
    expect(storage.data.get(key("menu"))).toBe(sortKeyValue("weekStart"));
    expect(storage.data.get(key("event"))).toBe(picked);
    expect(storage.data.get(key("album"))).toBe(sortKeyValue("date"));
  });
});

describe("isMenuRoute", () => {
  it("matches the menu list, a new menu and a duplicate only", () => {
    expect(isMenuRoute("#/collections/menu")).toBe(true);
    expect(isMenuRoute("#/collections/menu/~")).toBe(true);
    expect(isMenuRoute("#/collections/new/menu")).toBe(true);
    expect(isMenuRoute("#/collections/duplicate/menu/2026-12-14")).toBe(true);
    expect(isMenuRoute("#/collections/menus")).toBe(false);
    expect(isMenuRoute("#/collections/event")).toBe(false);
    expect(isMenuRoute("#/collections/edit/menu/2026-12-14")).toBe(false);
  });
});

describe("HIDE_UNSORTABLE_CSS", () => {
  it("keeps Default, titles and dates; hides helper fields like the Word paste", () => {
    expect(HIDE_UNSORTABLE_CSS).toContain(`:not([value*='"name":""'])`);
    expect(HIDE_UNSORTABLE_CSS).toContain(`:not([value*='"name":"weekStart"'])`);
    expect(HIDE_UNSORTABLE_CSS).not.toContain("wordPasteHelper");
    expect(HIDE_UNSORTABLE_CSS.startsWith('select[name="sort"] option')).toBe(true);
  });
});

describe("installListSettings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("adds its listeners once and loads menus with the newest CMS", () => {
    vi.useFakeTimers();
    const listeners: Record<string, (() => void)[]> = {};
    vi.stubGlobal("window", {
      location: { hash: "#/collections/event" },
      localStorage: memoryStorage(),
      addEventListener: (type: string, listener: () => void) => {
        (listeners[type] ??= []).push(listener);
      },
    });
    vi.stubGlobal("document", {
      getElementById: () => null,
      createElement: () => ({}),
      head: { appendChild: () => undefined },
    });
    const first = { name: "first" } as unknown as TinaCMS;
    const second = { name: "second" } as unknown as TinaCMS;

    installListSettings(first);
    installListSettings(second);
    expect(listeners.hashchange).toHaveLength(1);
    expect(listeners.popstate).toHaveLength(1);

    // Loaded at startup whatever the route.
    loadSavedMenus.mockClear();
    vi.runAllTimers();
    expect(loadSavedMenus).toHaveBeenCalledWith(second);

    loadSavedMenus.mockClear();
    (window.location as { hash: string }).hash = "#/collections/new/menu";
    listeners.hashchange[0]();
    expect(loadSavedMenus).toHaveBeenCalledTimes(1);
    expect(loadSavedMenus).toHaveBeenCalledWith(second);
  });
});
