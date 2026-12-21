/**
 * The sidebar lists the collections in the order of tina/config.ts. It must
 * follow the start screen (tina/admin/shell/tasks.ts), so the same thing is
 * in the same place on both.
 */
import { expect, it, vi } from "vitest";

vi.mock("tinacms", () => ({
  defineConfig: (config: unknown) => config,
  wrapFieldsWithMeta: (component: unknown) => component,
  Button: () => null,
  GroupListField: () => null,
  useCMS: () => null,
}));
vi.mock("next-tinacms-s3", () => ({ TinaCloudS3MediaStore: class {} }));

import config from "../tina/config";
import { collectionsUsedByTasks } from "../tina/admin/shell/tasks";

it("orders the sidebar like the start screen", () => {
  const sidebar = (
    config as unknown as { schema: { collections: { name: string }[] } }
  ).schema.collections.map((collection) => collection.name);
  expect(sidebar.slice(0, 5)).toEqual([
    "menu",
    "event",
    "announcement",
    "officialDocument",
    "album",
  ]);
  const startScreen = collectionsUsedByTasks();
  expect(sidebar.filter((name) => startScreen.includes(name))).toEqual(startScreen);
});
