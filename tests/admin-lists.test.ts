import { describe, expect, it, vi } from "vitest";

vi.mock("../tina/fields/menu-schedule", () => ({ loadSavedMenus: vi.fn() }));

import {
  applyNewestFirstDefaults,
  isMenuRoute,
  LIST_SORT_STORAGE_PREFIX,
  sortKeyValue,
} from "../tina/admin/lists";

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
