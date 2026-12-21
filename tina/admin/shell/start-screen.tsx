import * as React from "react";
import {
  CalendarStarIcon,
  FileTextIcon,
  FolderOpenIcon,
  ForkKnifeIcon,
  ImagesIcon,
  MegaphoneIcon,
} from "@phosphor-icons/react";
import { useCMS } from "tinacms";
import {
  FREQUENT_TASKS,
  RARE_TASKS,
  targetHash,
  type Task,
  type TaskAction,
} from "./tasks";
import { greetingFor } from "./greeting";
import { findSingleDocument, type SingleDocuments } from "./single-documents";

/** Public, so she can open it from any computer. */
export const GUIDE_URL =
  "https://github.com/HayGrouve/ilindenche/blob/main/docs/CMS-GUIDE-BG.md";

const TASK_ICONS: Record<string, React.ComponentType<{ weight?: "duotone" }>> = {
  menu: ForkKnifeIcon,
  event: CalendarStarIcon,
  announcement: MegaphoneIcon,
  documents: FileTextIcon,
  albums: ImagesIcon,
  media: FolderOpenIcon,
};

/** Survives leaving the start screen and coming back. */
let knownSingles: SingleDocuments = {};

function useSingleDocuments(collections: readonly string[]): SingleDocuments {
  const cms = useCMS();
  const [singles, setSingles] = React.useState<SingleDocuments>(knownSingles);
  const key = collections.join(",");

  React.useEffect(() => {
    let cancelled = false;
    const request = cms.api?.tina?.request?.bind(cms.api.tina);
    if (!request) return;
    for (const collection of key.split(",")) {
      findSingleDocument(request, collection)
        .then((breadcrumbs) => {
          if (cancelled || !breadcrumbs) return;
          knownSingles = { ...knownSingles, [collection]: breadcrumbs };
          setSingles(knownSingles);
        })
        // The button then opens the list, which also leads to the document.
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [cms, key]);

  return singles;
}

function ActionLink({
  action,
  singles,
  className,
}: {
  action: TaskAction;
  singles: SingleDocuments;
  className: string;
}) {
  return (
    <a className={className} href={targetHash(action.target, singles)}>
      {action.label}
    </a>
  );
}

function TaskRow({ task, singles }: { task: Task; singles: SingleDocuments }) {
  const Icon = TASK_ICONS[task.id];
  const titleId = `ilc-task-${task.id}`;
  return (
    <li className="ilc-task" aria-labelledby={titleId}>
      {Icon ? (
        <span className="ilc-icon" aria-hidden="true">
          <Icon weight="duotone" />
        </span>
      ) : null}
      <div className="ilc-task-text">
        <h3 id={titleId}>{task.title}</h3>
        <p className="ilc-hint">{task.hint}</p>
      </div>
      <div className="ilc-actions">
        {task.actions.map((action) => (
          <ActionLink
            key={action.label}
            action={action}
            singles={singles}
            className={action.primary ? "ilc-btn ilc-btn-primary" : "ilc-btn"}
          />
        ))}
      </div>
    </li>
  );
}

const SINGLE_COLLECTIONS = [...FREQUENT_TASKS, ...RARE_TASKS].flatMap((task) =>
  task.actions.flatMap((action) =>
    action.target.kind === "single" ? [action.target.collection] : []
  )
);

export function StartScreen({ usersUrl }: { usersUrl?: string }) {
  const singles = useSingleDocuments(SINGLE_COLLECTIONS);
  const [greeting] = React.useState(() => greetingFor(new Date().getHours()));
  const siteUrl =
    typeof window === "undefined" ? "/" : `${window.location.origin}/`;

  return (
    <div className="ilc-start" data-ilindenche-start="">
      <header className="ilc-head">
        <div>
          <h1>{greeting}!</h1>
          <p className="ilc-lead">
            Какво ще променяте днес? Най-честите задачи са най-отгоре.
          </p>
        </div>
        <a className="ilc-btn" href={siteUrl} target="_blank" rel="noopener">
          Отворете сайта ↗
        </a>
      </header>

      <section aria-labelledby="ilc-frequent">
        <h2 id="ilc-frequent" className="ilc-section-title">
          Чести задачи
        </h2>
        <ul className="ilc-tasks">
          {FREQUENT_TASKS.map((task) => (
            <TaskRow key={task.id} task={task} singles={singles} />
          ))}
        </ul>
      </section>

      <section className="ilc-rare" aria-labelledby="ilc-rare">
        <h2 id="ilc-rare" className="ilc-section-title">
          Други раздели
        </h2>
        <ul className="ilc-rare-list">
          {RARE_TASKS.flatMap((task) =>
            task.actions.map((action) => (
              <li key={`${task.id}-${action.label}`}>
                <ActionLink action={action} singles={singles} className="ilc-btn" />
              </li>
            ))
          )}
          {usersUrl ? (
            <li>
              <a
                className="ilc-btn"
                href={usersUrl}
                target="_blank"
                rel="noopener"
              >
                Потребители (TinaCloud) ↗
              </a>
            </li>
          ) : null}
        </ul>
      </section>

      <section className="ilc-help" aria-labelledby="ilc-help">
        <h2 id="ilc-help" className="ilc-section-title">
          Полезно да знаете
        </h2>
        <ul>
          <li>
            След <strong>„Запазване“</strong> промяната се появява на сайта
            след 2–3 минути. Обновете страницата на сайта, за да я видите.
          </li>
          <li>
            <strong>Снимки на деца</strong> — само с писмено съгласие на
            родителите и без пълни имена под снимките.
          </li>
          <li>
            Към тази страница се връщате от <strong>„Начало“</strong> най-горе
            в лявото меню (на телефон менюто се отваря с ☰).
          </li>
        </ul>
        <a className="ilc-help-link" href={GUIDE_URL} target="_blank" rel="noopener">
          Подробно ръководство за редактора ↗
        </a>
      </section>
    </div>
  );
}
