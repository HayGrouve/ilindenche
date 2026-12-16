import * as React from "react";
import { useCMS, type Form } from "tinacms";
import { getSofiaDateIso } from "../../src/lib/sofia-date";
import { normalizeWeekDates } from "./menu-defaults";
import {
  describeMenuSchedule,
  getMenuSlug,
  loadSavedMenus,
  type EditedMenu,
  type MenuSchedule,
  type SavedMenu,
} from "./menu-schedule";

const TONES: Record<MenuSchedule["tone"], React.CSSProperties> = {
  live: { borderColor: "#86EFAC", backgroundColor: "#F0FDF4", color: "#14532D" },
  waiting: { borderColor: "#93C5FD", backgroundColor: "#EFF6FF", color: "#1E3A8A" },
  past: { borderColor: "#CBD5E1", backgroundColor: "#F8FAFC", color: "#334155" },
  start: { borderColor: "#CBD5E1", backgroundColor: "#F8FAFC", color: "#334155" },
  problem: { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2", color: "#991B1B" },
};

function readEditedMenu(form: Form): EditedMenu {
  const values = (form.values ?? {}) as EditedMenu;
  const initialValues = form.initialValues as EditedMenu | undefined;
  const { dirtyFields } = form.finalForm.getState();
  return {
    weekStart: values.weekStart,
    weekEnd: values.weekEnd,
    weekLabel: values.weekLabel,
    days: values.days,
    slug: form.crudType === "create" ? undefined : getMenuSlug(form.path),
    savedWeekStart: initialValues?.weekStart,
    savedDays: initialValues?.days,
    isUntouched:
      form.crudType === "create" &&
      Object.keys(dirtyFields).every((name) => name === "filename"),
  };
}

/**
 * Keeps the locked file name of a new menu equal to its first day. TinaCMS
 * stops doing so after the first press of „Save“, also when it was refused.
 */
function syncNewMenuFilename(form: Form): void {
  if (form.crudType !== "create") return;
  const values = (form.values ?? {}) as EditedMenu & { filename?: string };
  const { weekStart } = normalizeWeekDates(values);
  if (weekStart && values.filename !== weekStart) {
    form.change("filename", weekStart);
  }
}

/** Says when the site shows the menu in the form, and what it shows now. */
export function MenuScheduleNotice({ form }: { form: Form }) {
  const cms = useCMS();
  const [saved, setSaved] = React.useState<SavedMenu[] | null>(null);
  const [menu, setMenu] = React.useState<EditedMenu>(() => readEditedMenu(form));

  // Loaded again after every save (the form is no longer dirty).
  const [savedAt, setSavedAt] = React.useState(0);
  React.useEffect(() => {
    let isCurrent = true;
    loadSavedMenus(cms).then(
      (menus) => isCurrent && setSaved(menus),
      () => isCurrent && setSaved(null)
    );
    return () => {
      isCurrent = false;
    };
  }, [cms, savedAt]);

  React.useEffect(
    () =>
      form.subscribe(
        ({ submitSucceeded, submitting }) => {
          setMenu(readEditedMenu(form));
          if (!submitting) syncNewMenuFilename(form);
          if (submitSucceeded && !submitting) setSavedAt(Date.now());
        },
        { values: true, initialValues: true, submitting: true, submitSucceeded: true }
      ),
    [form]
  );

  const schedule = saved && describeMenuSchedule(menu, saved, getSofiaDateIso());
  if (!schedule) return null;

  return (
    <div
      role={schedule.tone === "problem" ? "alert" : "status"}
      style={{
        ...TONES[schedule.tone],
        boxSizing: "border-box",
        borderRadius: "8px",
        borderWidth: "1px",
        borderStyle: "solid",
        padding: "8px 10px",
        fontSize: "12.5px",
        lineHeight: 1.45,
        whiteSpace: "normal",
        overflowWrap: "anywhere",
      }}
    >
      <strong style={{ display: "block" }}>{schedule.message}</strong>
      <p style={{ margin: "6px 0 0" }}>{schedule.now}</p>
      {schedule.waiting.length > 0 ? (
        <>
          <p style={{ margin: "6px 0 0" }}>Чакат реда си:</p>
          <ul style={{ margin: 0, paddingLeft: "18px", listStyle: "disc" }}>
            {schedule.waiting.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
