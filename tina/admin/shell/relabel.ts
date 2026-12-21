/**
 * Tina prints a screen's `name` as its sidebar label and uses the same name
 * for its route (`#/screens/<slug>`), and its slugify drops Cyrillic. So the
 * start screen is registered as "nachalo" and the visible text is swapped
 * for "Начало" here. React leaves the swapped text alone: it only rewrites a
 * text node when its own value changes, and new nodes are fixed before the
 * next paint (MutationObserver callbacks run as microtasks).
 */

/**
 * Never touched: what the editor is writing and form values. The same
 * subtrees the interface translator skips (tina/admin/i18n/dom.ts), plus
 * form controls.
 */
export const RELABEL_SKIPPED = [
  '[contenteditable]:not([contenteditable="false"])',
  "[data-slate-editor]",
  '[translate="no"]',
  "input",
  "textarea",
  "select",
  "option",
  "iframe",
  "script",
  "style",
  "code",
  "pre",
].join(", ");

interface ParentLike {
  closest(selector: string): unknown;
}

export function relabelTextNodes(
  root: Node,
  from: string,
  to: string
): number {
  const doc = root.ownerDocument ?? (root as Document);
  let changed = 0;
  const fix = (node: Node) => {
    if (node.nodeType !== 3 || node.nodeValue?.trim() !== from) return;
    const parent = node.parentElement as ParentLike | null;
    if (!parent || parent.closest(RELABEL_SKIPPED) !== null) return;
    node.nodeValue = node.nodeValue.replace(from, to);
    changed += 1;
  };
  fix(root);
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) {
    return changed;
  }
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) fix(node);
  return changed;
}

export function watchAndRelabel(
  doc: Document,
  from: string,
  to: string
): () => void {
  relabelTextNodes(doc.body, from, to);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") {
        relabelTextNodes(record.target, from, to);
      }
      record.addedNodes.forEach((node) => relabelTextNodes(node, from, to));
    }
  });
  observer.observe(doc.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  return () => observer.disconnect();
}
