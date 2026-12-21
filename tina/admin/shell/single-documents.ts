/**
 * Finds the one document of a single-document collection (announcement,
 * site settings) through Tina's GraphQL API, so the start screen does not
 * hardcode its file name.
 */

export type SingleDocuments = Readonly<Record<string, readonly string[]>>;

type Request = (
  query: string,
  options: { variables: Record<string, unknown> }
) => Promise<unknown>;

export const SINGLE_DOCUMENT_QUERY = `#graphql
query($collection: String!) {
  collection(collection: $collection) {
    documents(first: 2) {
      edges { node { ... on Document { _sys { breadcrumbs } } } }
    }
  }
}`;

interface Response {
  collection?: {
    documents?: {
      edges?: { node?: { _sys?: { breadcrumbs?: unknown } } | null }[] | null;
    } | null;
  } | null;
}

/**
 * Breadcrumbs (path without extension, split on folders) of the only
 * document, or undefined when there is none or more than one.
 */
export function singleDocumentFromResponse(
  response: unknown
): readonly string[] | undefined {
  const data = response as Response & { data?: Response };
  const edges = (data?.collection ?? data?.data?.collection)?.documents?.edges;
  if (!Array.isArray(edges) || edges.length !== 1) return undefined;
  const breadcrumbs = edges[0]?.node?._sys?.breadcrumbs;
  return Array.isArray(breadcrumbs) &&
    breadcrumbs.length > 0 &&
    breadcrumbs.every((part) => typeof part === "string" && part !== "")
    ? (breadcrumbs as string[])
    : undefined;
}

export async function findSingleDocument(
  request: Request,
  collection: string
): Promise<readonly string[] | undefined> {
  const response = await request(SINGLE_DOCUMENT_QUERY, {
    variables: { collection },
  });
  return singleDocumentFromResponse(response);
}
