import * as React from "react";
import { useCMS, type Form } from "tinacms";
import { getSofiaDateIso } from "../../src/lib/sofia-date";
import {
  deriveWeekFromStart,
  getDefaultWeeklyMenuItem,
  normalizeWeekDates,
} from "./menu-defaults";
import {
  createSaveWatcher,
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
    pdfKindergarten: values.pdfKindergarten,
    pdfNursery: values.pdfNursery,
    slug: form.crudType === "create" ? undefined : getMenuSlug(form.path),
    savedWeekStart: initialValues?.weekStart,
    savedDays: initialValues?.days,
    savedPdfKindergarten: initialValues?.pdfKindergarten,
    savedPdfNursery: initialValues?.pdfNursery,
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

/**
 * A new menu form opened before the saved menus were known (e.g. a reload on
 * the form) starts on this week even when it has a menu. Once they are
 * known, move the untouched form to the first week without one. A duplicate
 * keeps its dates: the notice tells her what to change.
 *
 * The form is initialised with the new week rather than changed, so the
 * week counts as how the form opened: nothing is „unsaved“ and „Reset“
 * keeps it.
 */
function moveUntouchedNewMenuToFreeWeek(form: Form, saved: readonly SavedMenu[]): void {
  const initialValues = form.initialValues as { days?: unknown } | undefined;
  if (!readEditedMenu(form).isUntouched || Array.isArray(initialValues?.days)) {
    return;
  }
  const free = getDefaultWeeklyMenuItem(new Date(), saved);
  const { weekStart } = normalizeWeekDates((form.values ?? {}) as EditedMenu);
  if (weekStart === free.weekStart) return;
  form.finalForm.initialize({
    ...(form.finalForm.getState().values as Record<string, unknown>),
    ...free,
    filename: free.weekStart,
  });
}

/**
 * When the first day is changed, Friday, the period and the day dates follow
 * it (see `deriveWeekFromStart`). Fields that already match are not touched.
 */
function followNewWeekStart(form: Form): void {
  const values = (form.values ?? {}) as EditedMenu & {
    days?: { dayKey?: string; date?: string }[];
  };
  const derived = deriveWeekFromStart(values.weekStart, values.days);
  if (!derived) return;
  const { weekEnd } = normalizeWeekDates({ weekEnd: values.weekEnd });
  form.finalForm.batch(() => {
    if (weekEnd !== derived.weekEnd) form.change("weekEnd", derived.weekEnd);
    if (values.weekLabel !== derived.weekLabel) {
      form.change("weekLabel", derived.weekLabel);
    }
    derived.days.forEach((day, index) => {
      if (day?.date !== values.days?.[index]?.date) {
        form.change(`days.${index}.date`, day.date);
      }
    });
  });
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
      (menus) => {
        if (!isCurrent) return;
        moveUntouchedNewMenuToFreeWeek(form, menus);
        setSaved(menus);
      },
      () => isCurrent && setSaved(null)
    );
    return () => {
      isCurrent = false;
    };
  }, [cms, form, savedAt]);

  React.useEffect(() => {
    // `undefined` until the first call, which only records the week.
    let lastWeekStart: string | null | undefined;
    const isSaveDone = createSaveWatcher();
    return form.subscribe(
      ({ submitting, pristine, values, initialValues }) => {
        const { weekStart } = normalizeWeekDates((values ?? {}) as EditedMenu);
        const { weekStart: initialWeekStart } = normalizeWeekDates(
          (initialValues ?? {}) as EditedMenu
        );
        const changedByHer =
          lastWeekStart !== undefined &&
          weekStart !== lastWeekStart &&
          weekStart !== initialWeekStart;
        lastWeekStart = weekStart ?? null;
        if (changedByHer && !submitting) followNewWeekStart(form);
        setMenu(readEditedMenu(form));
        if (!submitting) syncNewMenuFilename(form);
        if (isSaveDone({ submitting, pristine })) setSavedAt(Date.now());
      },
      { values: true, initialValues: true, submitting: true, pristine: true }
    );
  }, [form]);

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
