import { translateUiText } from "./translate";

/** Attributes that carry visible or spoken interface text. */
export const TRANSLATED_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"];

/**
 * Never look inside these: the text the editor is writing (rich text is a
 * contenteditable Slate editor), code, the site preview iframe, and anything
 * marked `translate="no"`.
 */
const SKIPPED_SUBTREES = [
  '[contenteditable]:not([contenteditable="false"])',
  "[data-slate-editor]",
  '[translate="no"]',
  "iframe",
  "script",
  "style",
  "code",
  "pre",
].join(", ");

// NodeFilter / Node constants, spelled out so this also runs where the
// globals are missing.
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const SHOW_ELEMENT = 0x1;
const SHOW_TEXT = 0x4;
const FILTER_ACCEPT = 1;
const FILTER_REJECT = 2;

function isSkipped(element: Element): boolean {
  return element.closest(SKIPPED_SUBTREES) !== null;
}

function translateText(node: Text): void {
  const parent = node.parentElement;
  if (!parent) return;
  // A textarea's text is its value; an <option> without a value attribute
  // uses its text as the value. Changing either would change form data.
  if (parent.tagName === "TEXTAREA") return;
  if (parent.tagName === "OPTION" && !parent.hasAttribute("value")) return;
  const bulgarian = translateUiText(node.data);
  if (bulgarian !== null && bulgarian !== node.data) node.data = bulgarian;
}

function translateAttribute(element: Element, name: string): void {
  const value = element.getAttribute(name);
  if (!value) return;
  const bulgarian = translateUiText(value, true);
  if (bulgarian !== null && bulgarian !== value) {
    element.setAttribute(name, bulgarian);
  }
}

function translateAttributes(element: Element): void {
  for (const name of TRANSLATED_ATTRIBUTES) translateAttribute(element, name);
}

/** Translates `root` and everything under it, skipping the editor's content. */
export function translateTree(root: Node): void {
  if (root.nodeType === TEXT_NODE) {
    const parent = root.parentElement;
    if (parent && !isSkipped(parent)) translateText(root as Text);
    return;
  }
  if (root.nodeType !== ELEMENT_NODE) return;
  const element = root as Element;
  if (isSkipped(element)) return;
  translateAttributes(element);

  const document = element.ownerDocument;
  const walker = document.createTreeWalker(element, SHOW_ELEMENT | SHOW_TEXT, {
    acceptNode: (node) =>
      node.nodeType === ELEMENT_NODE &&
      (node as Element).matches(SKIPPED_SUBTREES)
        ? FILTER_REJECT
        : FILTER_ACCEPT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === TEXT_NODE) translateText(node as Text);
    else translateAttributes(node as Element);
  }
}

function handleRecords(records: MutationRecord[]): void {
  for (const record of records) {
    if (record.type === "childList") {
      record.addedNodes.forEach((node) => {
        // Only nodes still in the page; React often adds and removes in one go.
        if (node.isConnected) translateTree(node);
      });
    } else if (record.type === "characterData") {
      translateTree(record.target);
    } else if (record.type === "attributes" && record.attributeName) {
      const element = record.target as Element;
      if (!isSkipped(element)) translateAttribute(element, record.attributeName);
    }
  }
}

export type UiTranslator = {
  /** Stops watching the page. Text already translated stays translated. */
  disconnect: () => void;
};

/**
 * Translates `root` now and keeps translating whatever Tina adds or changes
 * under it. Each batch of changes is handled once, right after React writes
 * it and before the browser paints, so English never flashes on screen.
 * The translator's own writes are dropped (`takeRecords`) so it never
 * reacts to itself.
 */
export function observeUiText(root: Element): UiTranslator {
  translateTree(root);
  const observer = new MutationObserver((records) => {
    handleRecords(records);
    observer.takeRecords();
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATED_ATTRIBUTES,
  });
  return { disconnect: () => observer.disconnect() };
}
