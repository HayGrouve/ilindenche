import { REFERENCE_GROUP_HEADINGS } from "./dictionary";
import { translateUiText } from "./translate";

/** Attributes that carry visible or spoken interface text. */
export const TRANSLATED_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"];

/**
 * The name shown on each row of a list inside a form (a teacher in a group's
 * team, a day of the menu). It comes from the entry itself (`itemProps`), so
 * a teacher called "Save" must stay "Save". Tina renders the row as a
 * dnd-kit sortable (`aria-roledescription="sortable"`) holding a click
 * target `div` whose first `span` is the name (`GroupLabel`). Its red error
 * variant ("Invalid Block") is Tina's own text and is still translated.
 */
export const LIST_ROW_LABEL =
  '[aria-roledescription="sortable"] > div > span:not(.text-red-500)';

/**
 * Never look inside these: the text the editor is writing (rich text is a
 * contenteditable Slate editor), the entries offered in a reference picker
 * (their titles), the names of list rows, code, the site preview iframe, and
 * anything marked `translate="no"`.
 */
const SKIPPED_SUBTREES = [
  '[contenteditable]:not([contenteditable="false"])',
  "[data-slate-editor]",
  "[cmdk-item]",
  LIST_ROW_LABEL,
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

/**
 * A body cell of a table that holds data, not controls: in the collection
 * lists these show the entries' titles and file names, which must stay as
 * written even if a title is literally "Save". Cells with a button (the ⋮
 * row menu, date-picker days) are Tina's controls and are translated.
 */
function isDataCell(cell: Element): boolean {
  return (
    cell.tagName === "TD" &&
    cell.parentElement?.parentElement?.tagName === "TBODY" &&
    cell.querySelector("button, [role='button'], [aria-haspopup]") === null
  );
}

function skipsSubtree(element: Element): boolean {
  return element.matches(SKIPPED_SUBTREES) || isDataCell(element);
}

function isSkipped(element: Element): boolean {
  if (element.closest(SKIPPED_SUBTREES) !== null) return true;
  const cell = element.closest("td");
  return cell !== null && isDataCell(cell);
}

function translateText(node: Text): void {
  const parent = node.parentElement;
  if (!parent) return;
  // A textarea's text is its value; an <option> without a value attribute
  // uses its text as the value. Changing either would change form data.
  if (parent.tagName === "TEXTAREA") return;
  if (parent.tagName === "OPTION" && !parent.hasAttribute("value")) return;
  const bulgarian = parent.hasAttribute("cmdk-group-heading")
    ? (REFERENCE_GROUP_HEADINGS[node.data.trim()] ?? null)
    : translateUiText(node.data);
  if (bulgarian === null || bulgarian === node.data) return;
  node.data = bulgarian;
  // Tina title-cases some labels with CSS (`capitalize`), which is wrong
  // for Bulgarian („Снимки И Файлове“).
  if (parent.classList.contains("capitalize")) parent.style.textTransform = "none";
  // Tina's reference link ("Edit in CMS") is set in capitals, which shouts
  // in Bulgarian („ОТВАРЯНЕ НА ЗАПИСА“).
  if (parent.classList.contains("uppercase") && KEEP_CASE.has(bulgarian.trim())) {
    parent.style.textTransform = "none";
  }
  if (WIDE_MENU_ITEMS.has(bulgarian.trim())) fitMenuItem(parent);
}

/** Translated labels Tina sets in capitals that should keep their case. */
const KEEP_CASE = new Set(["Отваряне на записа", "Редактиране"]);

/**
 * Menu items whose Bulgarian is longer than the fixed-width menu Tina puts
 * them in (the rich-text table menu is 180px wide).
 */
const WIDE_MENU_ITEMS = new Set(["Изтриване на таблицата"]);

/** Lets the menu grow to fit the item on one line instead of wrapping. */
function fitMenuItem(element: HTMLElement): void {
  const item = element.closest<HTMLElement>('[role="menuitem"]');
  const menu = item?.closest<HTMLElement>('[role="menu"]');
  if (!item || !menu) return;
  item.style.whiteSpace = "nowrap";
  menu.style.width = "max-content";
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
      node.nodeType === ELEMENT_NODE && skipsSubtree(node as Element)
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
