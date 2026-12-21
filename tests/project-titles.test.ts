import { describe, expect, it } from "vitest";
import { loadProjectTitles, projectRowLabel } from "../tina/fields/project-titles";

describe("related-project rows of an event", () => {
  it("show the file name until the titles are in, then the title", async () => {
    expect(projectRowLabel("content/projects/primeren-proekt.mdx")).toBe("primeren-proekt");
    expect(projectRowLabel(undefined)).toBe("Проект");
    expect(projectRowLabel("")).toBe("Проект");

    const edges = [
      { node: { title: " Примерен проект ", _sys: { relativePath: "primeren-proekt.mdx" } } },
      { node: { title: null, _sys: { relativePath: "bez-zaglavie.mdx" } } },
      null,
    ];
    await loadProjectTitles({
      api: { tina: { request: async () => ({ projectConnection: { edges } }) } },
    });
    expect(projectRowLabel("content/projects/primeren-proekt.mdx")).toBe("Примерен проект");
    expect(projectRowLabel("content/projects/bez-zaglavie.mdx")).toBe("bez-zaglavie");
  });

  it("fails while the editor's API is not ready, so the caller tries again", async () => {
    await expect(loadProjectTitles({ api: {} })).rejects.toThrow();
  });
});
