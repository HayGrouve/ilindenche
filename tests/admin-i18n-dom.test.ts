// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { observeUiText, translateTree, type UiTranslator } from "../tina/admin/i18n/dom";
import {
  BULGARIAN_UI_CSS,
  installBulgarianUiStyles,
  MEDIA_BREADCRUMB,
} from "../tina/admin/i18n/styles";

/** Lets the MutationObserver callbacks run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

let root: HTMLElement;
let translator: UiTranslator | null = null;

beforeEach(() => {
  root = document.createElement("div");
  document.body.append(root);
});

afterEach(() => {
  translator?.disconnect();
  translator = null;
  root.remove();
});

describe("translateTree", () => {
  it("translates text and interface attributes", () => {
    root.innerHTML = `
      <button title="Close" aria-label="More options">Save</button>
      <input placeholder="Search..." value="Save">
      <img alt="Tina the Llama playing a large orange key like a guitar.">
      <h3>Delete <strong>2026-12-07.json</strong></h3>`;
    translateTree(root);

    const button = root.querySelector("button")!;
    expect(button.textContent).toBe("Запазване");
    expect(button.title).toBe("Затваряне");
    expect(button.getAttribute("aria-label")).toBe("Още действия");
    expect(root.querySelector("input")!.placeholder).toBe("Търсене…");
    expect(root.querySelector("img")!.alt).toMatch(/^Илюстрация/);
    expect(root.querySelector("h3")!.textContent).toBe("Изтриване на 2026-12-07.json");
  });

  it("never changes what the editor wrote", () => {
    root.innerHTML = `
      <div contenteditable="true"><p>Save</p><a title="Close">Delete</a></div>
      <div data-slate-editor="true"><span>Reset</span></div>
      <div translate="no">Cancel</div>
      <code>Save</code>
      <textarea>Save</textarea>
      <input value="Delete">
      <select>
        <option>Default</option>
        <option value="">Choose an option</option>
      </select>`;
    const textarea = root.querySelector("textarea")!;
    const input = root.querySelector("input")!;
    translateTree(root);

    expect(root.querySelector("[contenteditable] p")!.textContent).toBe("Save");
    expect(root.querySelector("[contenteditable] a")!.textContent).toBe("Delete");
    expect(root.querySelector("[contenteditable] a")!.getAttribute("title")).toBe("Close");
    expect(root.querySelector("[data-slate-editor]")!.textContent).toBe("Reset");
    expect(root.querySelector("[translate=no]")!.textContent).toBe("Cancel");
    expect(root.querySelector("code")!.textContent).toBe("Save");
    expect(textarea.value).toBe("Save");
    expect(input.value).toBe("Delete");
    const [noValue, withValue] = root.querySelectorAll("option");
    // An option without a value attribute submits its text: keep it.
    expect(noValue.textContent).toBe("Default");
    expect(withValue.textContent).toBe("Изберете…");
    expect((withValue as HTMLOptionElement).value).toBe("");
  });

  it("leaves content that is not Tina's English alone", () => {
    root.innerHTML = `<td>Коледно тържество</td><td>2026-12-07</td><td title="grupa-delfin">menu</td>`;
    const before = root.innerHTML;
    translateTree(root);
    expect(root.innerHTML).toBe(before);
  });

  it("keeps entry titles in a list table but translates the table's controls", () => {
    root.innerHTML = `
      <table>
        <thead><tr><th>Title</th><th>Filename</th><th></th></tr></thead>
        <tbody><tr>
          <td><a><span>Save</span><span>content/events/save.mdx</span></a></td>
          <td><span title="Delete">Delete</span></td>
          <td><button aria-label="More options">Edit</button></td>
        </tr></tbody>
      </table>`;
    translateTree(root);
    const [title, file, menu] = root.querySelectorAll("tbody td");
    expect([...root.querySelectorAll("th")].map((th) => th.textContent)).toEqual([
      "Заглавие",
      "Име на файла",
      "",
    ]);
    expect(title.textContent).toBe("Savecontent/events/save.mdx");
    expect(file.textContent).toBe("Delete");
    expect(file.querySelector("span")!.title).toBe("Delete");
    expect(menu.querySelector("button")!.textContent).toBe("Редактиране");
    expect(menu.querySelector("button")!.getAttribute("aria-label")).toBe("Още действия");
  });

  it("leaves the entries offered in a reference picker alone", () => {
    root.innerHTML = `
      <div cmdk-list aria-label="Suggestions"><div cmdk-group>
        <div cmdk-group-heading>project</div>
        <div cmdk-item role="option"><span>Delete</span></div>
      </div></div>`;
    translateTree(root);
    expect(root.querySelector("[cmdk-item]")!.textContent).toBe("Delete");
    expect(root.querySelector("[cmdk-group-heading]")!.textContent).toBe("Проекти");
    expect(root.querySelector("[cmdk-list]")!.getAttribute("aria-label")).toBe("Предложения");
  });

  it("widens the table menu instead of wrapping its long Bulgarian label", () => {
    root.innerHTML = `
      <div role="menu" class="w-[180px]">
        <div role="menuitem">Merge cells</div>
        <div role="menuitem"><svg></svg>Delete table</div>
      </div>`;
    translateTree(root);
    const [merge, remove] = root.querySelectorAll<HTMLElement>("[role=menuitem]");
    expect(remove.textContent).toBe("Изтриване на таблицата");
    expect(remove.style.whiteSpace).toBe("nowrap");
    expect(root.querySelector<HTMLElement>("[role=menu]")!.style.width).toBe("max-content");
    expect(merge.style.whiteSpace).toBe("");
  });

  it("keeps the names of list rows in a form but translates the rows' chrome", () => {
    // Tina's group-list row (ItemHeader > ItemClickTarget > GroupLabel); the
    // name comes from the entry ("Save" is a teacher's name here).
    const row = (name: string, labelClass = "text-gray-600") => `
      <div role="button" aria-roledescription="sortable" aria-describedby="DndDescribedBy-0">
        <div><svg></svg></div>
        <div class="group"><span class="${labelClass}">${name}</span><svg></svg></div>
        <button type="button" title="Delete"><svg></svg></button>
      </div>`;
    root.innerHTML = `${row("Save")}${row("Delete")}${row(
      "Invalid Block",
      "text-red-500",
    )}`;
    translateTree(root);
    const labels = [...root.querySelectorAll("[aria-roledescription] > div > span")];
    expect(labels.map((label) => label.textContent)).toEqual(["Save", "Delete", "Невалиден блок"]);
    expect(root.querySelector("button")!.title).toBe("Изтриване");
  });

  it("uses × in the table-size grid", () => {
    // React renders `{rows}, " x ", {cols}` as three text nodes.
    const grid = document.createElement("div");
    grid.append("3", " x ", "4");
    root.append(grid);
    translateTree(root);
    expect(root.textContent).toBe("3 × 4");
  });

  it("stops capitals on the translated reference link only", () => {
    root.innerHTML = `
      <a class="uppercase" href="#"><svg></svg>Edit in CMS</a>
      <h4 class="uppercase">Collections</h4>`;
    translateTree(root);
    const link = root.querySelector("a")!;
    expect(link.textContent).toBe("Отваряне на записа");
    expect(link.style.textTransform).toBe("none");
    expect(root.querySelector("h4")!.style.textTransform).toBe("");
  });

  it("names reference-picker groups after the collection label", () => {
    root.innerHTML = `
      <div cmdk-group><div cmdk-group-heading>project</div>
        <div cmdk-item>project</div></div>`;
    translateTree(root);
    expect(root.querySelector("[cmdk-group-heading]")!.textContent).toBe("Проекти");
    // Only the heading: anywhere else "project" is not Tina's text.
    expect(root.querySelector("[cmdk-item]")!.textContent).toBe("project");
  });

  it("stops CSS title-casing of translated labels", () => {
    root.innerHTML = `<button class="capitalize">Media</button><span class="capitalize">events</span>`;
    translateTree(root);
    const [button, folder] = root.children as unknown as HTMLElement[];
    expect(button.textContent).toBe("Снимки и файлове");
    expect(button.style.textTransform).toBe("none");
    expect(folder.style.textTransform).toBe("");
  });

  it("is idempotent", () => {
    root.innerHTML = `<p>Unsaved changes</p><span title="View file history" aria-label="Back to Събития">Back to Събития</span>`;
    translateTree(root);
    const once = root.innerHTML;
    translateTree(root);
    expect(root.innerHTML).toBe(once);
    // "Back to …" is only Tina's when it is an aria-label; as text it could be a title.
    expect(root.textContent).toBe("Има незапазени промениBack to Събития");
    expect(root.querySelector("span")!.getAttribute("aria-label")).toBe("Назад към „Събития“");
  });
});

describe("observeUiText", () => {
  it("translates what is already there and what is added later", async () => {
    root.innerHTML = `<button>Save</button>`;
    translator = observeUiText(root);
    expect(root.textContent).toBe("Запазване");

    const dialog = document.createElement("div");
    dialog.innerHTML = `<h2>Rename <b>banner</b></h2><button>Cancel</button>`;
    root.append(dialog);
    await settle();
    expect(dialog.textContent).toBe("Преименуване на bannerОтказ");
  });

  it("leaves a list row's title alone when it is added later", async () => {
    root.innerHTML = `<table><tbody></tbody></table>`;
    translator = observeUiText(root);
    root.querySelector("tbody")!.innerHTML = `<tr><td><a>Save</a></td><td><button>Delete</button></td></tr>`;
    await settle();
    expect(root.querySelector("a")!.textContent).toBe("Save");
    expect(root.querySelector("button")!.textContent).toBe("Изтриване");

    root.querySelector("a")!.firstChild!.nodeValue = "Reset";
    await settle();
    expect(root.querySelector("a")!.textContent).toBe("Reset");
  });

  it("keeps a form list row's name while she types it", async () => {
    root.innerHTML = `<div aria-roledescription="sortable"><div><span>Служител</span></div></div>`;
    translator = observeUiText(root);
    const label = root.querySelector("span")!;
    label.firstChild!.nodeValue = "Save";
    await settle();
    expect(label.textContent).toBe("Save");
  });

  it("translates text and attributes that React changes later", async () => {
    root.innerHTML = `<span title="Close">No unsaved changes</span>`;
    translator = observeUiText(root);
    const span = root.querySelector("span")!;

    span.firstChild!.nodeValue = "Unsaved changes";
    span.setAttribute("title", "Hide editing panel");
    await settle();
    expect(span.textContent).toBe("Има незапазени промени");
    expect(span.title).toBe("Скриване на панела за редактиране");
  });

  it("does not react to its own writes", async () => {
    translator = observeUiText(root);
    const records: MutationRecord[] = [];
    const watcher = new MutationObserver((batch) => records.push(...batch));
    watcher.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });

    const button = document.createElement("button");
    button.textContent = "Save";
    root.append(button);
    await settle();
    await settle();
    watcher.disconnect();

    expect(button.textContent).toBe("Запазване");
    // One append, one translation; nothing after that.
    expect(records.filter((r) => r.type === "characterData")).toHaveLength(1);
  });

  it("ignores typing inside the rich-text editor", async () => {
    root.innerHTML = `<div contenteditable="true"><p></p></div>`;
    translator = observeUiText(root);
    const paragraph = root.querySelector("p")!;
    paragraph.append("Save");
    paragraph.firstChild!.nodeValue = "Delete";
    await settle();
    expect(paragraph.textContent).toBe("Delete");
  });

  it("stops after disconnect", async () => {
    translator = observeUiText(root);
    translator.disconnect();
    root.innerHTML = `<button>Save</button>`;
    await settle();
    expect(root.textContent).toBe("Save");
  });
});

describe("installBulgarianUiStyles", () => {
  it("targets Tina's media breadcrumb row and adds the styles once", () => {
    // Tina's exact classes (see the markup contract in admin-i18n-upgrade).
    root.innerHTML = `<div class="w-full flex items-center text-[16px] text-gray-300">
      <button class="capitalize pl-1.5">Media</button><span class="capitalize">events</span></div>`;
    expect(root.firstElementChild!.matches(MEDIA_BREADCRUMB)).toBe(true);
    expect(root.querySelectorAll(`${MEDIA_BREADCRUMB} > .capitalize`)).toHaveLength(2);

    installBulgarianUiStyles(document);
    installBulgarianUiStyles(document);
    const styles = document.querySelectorAll("#bulgarian-ui-styles");
    expect(styles).toHaveLength(1);
    expect(styles[0].textContent).toBe(BULGARIAN_UI_CSS);
    styles[0].remove();
  });
});
