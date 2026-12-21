import {
  collectionListHash,
  collectionNewHash,
  documentEditHash,
  MEDIA_MANAGER_SCREEN_NAME,
  screenHash,
} from "./routes";

/** Where a button on the start screen leads. */
export type TaskTarget =
  /** List of all documents of a collection. */
  | { kind: "list"; collection: string }
  /** Empty form for a new document. */
  | { kind: "new"; collection: string }
  /**
   * The one document of a single-document collection (announcement, site
   * settings). Its file name is looked up when the start screen opens, so
   * renaming the file does not break the button.
   */
  | { kind: "single"; collection: string }
  /** A Tina screen plugin, by its name. */
  | { kind: "screen"; screen: string };

export interface TaskAction {
  label: string;
  target: TaskTarget;
  /** The main button of the card (drawn filled). */
  primary?: boolean;
}

export interface Task {
  id: string;
  title: string;
  hint: string;
  actions: readonly TaskAction[];
}

/** Ordered by how often the headmistress needs them. */
export const FREQUENT_TASKS: readonly Task[] = [
  {
    id: "menu",
    title: "Седмично меню",
    hint: "Поставете таблицата от Word за следващата седмица.",
    actions: [
      { label: "Ново меню", target: { kind: "new", collection: "menu" }, primary: true },
      { label: "Всички менюта", target: { kind: "list", collection: "menu" } },
    ],
  },
  {
    id: "event",
    title: "Събития",
    hint: "Празници, тържества и събития от групите.",
    actions: [
      { label: "Ново събитие", target: { kind: "new", collection: "event" }, primary: true },
      { label: "Всички събития", target: { kind: "list", collection: "event" } },
    ],
  },
  {
    id: "announcement",
    title: "Извънредно съобщение",
    hint: "Лентата най-горе на сайта — при затваряне или срокове.",
    actions: [
      {
        label: "Променете съобщението",
        target: { kind: "single", collection: "announcement" },
        primary: true,
      },
    ],
  },
  {
    id: "documents",
    title: "Документи",
    hint: "Заповеди, правилници, бланки, отчети.",
    actions: [
      {
        label: "Нов документ",
        target: { kind: "new", collection: "officialDocument" },
        primary: true,
      },
      {
        label: "Всички документи",
        target: { kind: "list", collection: "officialDocument" },
      },
    ],
  },
  {
    id: "albums",
    title: "Албуми",
    hint: "Снимките в раздел „Галерия“ на сайта.",
    actions: [
      { label: "Нов албум", target: { kind: "new", collection: "album" }, primary: true },
      { label: "Всички албуми", target: { kind: "list", collection: "album" } },
    ],
  },
  {
    id: "media",
    title: "Снимки и файлове",
    hint: "Всички качени снимки и файлове, по папки.",
    actions: [
      {
        label: "Отворете снимките и файловете",
        target: { kind: "screen", screen: MEDIA_MANAGER_SCREEN_NAME },
        primary: true,
      },
    ],
  },
];

/** Needed a few times a year. */
export const RARE_TASKS: readonly Task[] = [
  {
    id: "groups",
    title: "Групи",
    hint: "Учители и снимки на групите.",
    actions: [{ label: "Групи", target: { kind: "list", collection: "group" } }],
  },
  {
    id: "projects",
    title: "Проекти",
    hint: "Програми, в които участва градината.",
    actions: [{ label: "Проекти", target: { kind: "list", collection: "project" } }],
  },
  {
    id: "pages",
    title: "Страници",
    hint: "Прием, дневен режим, история и др.",
    actions: [{ label: "Страници", target: { kind: "list", collection: "page" } }],
  },
  {
    id: "settings",
    title: "Настройки на сайта",
    hint: "Адреси, телефони, работно време, неработни дни.",
    actions: [
      {
        label: "Настройки на сайта",
        target: { kind: "single", collection: "siteSettings" },
      },
    ],
  },
];

/** Every collection the start screen links to. */
export function collectionsUsedByTasks(
  tasks: readonly Task[] = [...FREQUENT_TASKS, ...RARE_TASKS]
): string[] {
  const names = new Set<string>();
  for (const task of tasks) {
    for (const action of task.actions) {
      if (action.target.kind !== "screen") names.add(action.target.collection);
    }
  }
  return [...names];
}

/**
 * Hash link for a target. `singles` maps a single-document collection to the
 * breadcrumbs of its document (`["banner"]`); until that is known the button
 * opens the collection list, which also leads to the document.
 */
export function targetHash(
  target: TaskTarget,
  singles: Readonly<Record<string, readonly string[] | undefined>> = {}
): string {
  switch (target.kind) {
    case "list":
      return collectionListHash(target.collection);
    case "new":
      return collectionNewHash(target.collection);
    case "screen":
      return screenHash(target.screen);
    case "single": {
      const breadcrumbs = singles[target.collection];
      return breadcrumbs && breadcrumbs.length > 0
        ? documentEditHash(target.collection, breadcrumbs.join("/"))
        : collectionListHash(target.collection);
    }
  }
}
