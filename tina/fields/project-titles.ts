/**
 * Titles of the saved projects, for the rows of an event's „Свързани проекти“
 * list. Tina's row label (`itemProps`) cannot wait for a request, so the
 * titles are loaded once when the editor starts (tina/admin/lists) and the
 * row shows the file name until they are in.
 */

interface TinaRequester {
  api: {
    tina?: {
      request: (
        query: string,
        options: { variables: Record<string, unknown> }
      ) => Promise<unknown>;
    };
  };
}

const PROJECT_TITLES_QUERY = `query ProjectTitles {
  projectConnection(first: 200) {
    edges { node { title _sys { relativePath } } }
  }
}`;

const PROJECTS_PATH = "content/projects/";

let titles = new Map<string, string>();

export async function loadProjectTitles(cms: TinaRequester): Promise<void> {
  if (!cms.api.tina) throw new Error("The editor's API is not ready yet.");
  const data = (await cms.api.tina.request(PROJECT_TITLES_QUERY, {
    variables: {},
  })) as {
    projectConnection?: {
      edges?:
        | ({
            node?: { title?: string | null; _sys?: { relativePath?: string } } | null;
          } | null)[]
        | null;
    };
  } | undefined;
  const next = new Map<string, string>();
  for (const edge of data?.projectConnection?.edges ?? []) {
    const title = edge?.node?.title?.trim();
    const relativePath = edge?.node?._sys?.relativePath;
    if (title && relativePath) next.set(`${PROJECTS_PATH}${relativePath}`, title);
  }
  titles = next;
}

/** The label of a related-project row: the title, else the file name. */
export function projectRowLabel(reference: unknown): string {
  if (typeof reference !== "string" || reference.trim() === "") return "Проект";
  return (
    titles.get(reference.trim()) ??
    reference.replace(/^.*\//, "").replace(/\.mdx?$/, "")
  );
}
