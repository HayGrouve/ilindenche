/**
 * Ties bulk-upload state to one open form: a key per form *instance* (two
 * new events both have the id `content/events/new-post.mdx`, so the id is
 * not enough) and a signal when that form is really saved or reset.
 *
 * Pristine alone is not that signal: Tina briefly reports the form as
 * pristine whenever a photo in the list is opened or closed (the list's
 * fields unregister), while her unsaved photos are still there.
 */

interface FormStateLike {
  submitting?: boolean;
  initialValues?: unknown;
}

/** The parts of Tina's `Form` this module uses. */
export interface WatchableForm {
  finalForm: {
    subscribe: (
      listener: (state: FormStateLike) => void,
      subscription: { submitting: true; initialValues: true }
    ) => () => void;
  };
  reset: () => Promise<void> | void;
}

const formKeys = new WeakMap<object, string>();
let nextFormNumber = 1;

/** A key unique to this form object for as long as it lives. */
export function formInstanceKey(form: object): string {
  let key = formKeys.get(form);
  if (!key) {
    key = `form-${nextFormNumber++}`;
    formKeys.set(form, key);
  }
  return key;
}

const watchedForms = new WeakSet<object>();

/**
 * Calls `onSavedOrReset` after each successful save and each reset of the
 * form. Installed once per form and kept for the form's life (not the list
 * component's), so a save made while a photo is open still counts.
 */
export function watchFormSaveAndReset(
  form: WatchableForm,
  onSavedOrReset: () => void
): void {
  if (watchedForms.has(form)) return;
  watchedForms.add(form);

  // A real save ends with Tina calling `form.initialize(values)`, which gives
  // the form new initial values. A refused save (a `beforeSubmit` that
  // throws, see tina/fields/save-refusal.ts) does not, and final-form may
  // still report it as `submitSucceeded`, so that flag is not used.
  // The initial values are compared with the last ones seen before the
  // submit started (final-form may already report the new ones together
  // with `submitting: true`).
  let wasSubmitting = false;
  let initialValuesBeforeSubmit: unknown;
  form.finalForm.subscribe(
    ({ submitting, initialValues }) => {
      if (!submitting) {
        if (wasSubmitting && initialValues !== initialValuesBeforeSubmit) {
          onSavedOrReset();
        }
        initialValuesBeforeSubmit = initialValues;
      }
      wasSubmitting = Boolean(submitting);
    },
    { submitting: true, initialValues: true }
  );

  // Tina's „Отмяна на промените“ ends in `tinaForm.reset()`; final-form has
  // no reset event, so the form's own method is wrapped.
  const reset = form.reset.bind(form);
  form.reset = async () => {
    await reset();
    onSavedOrReset();
  };
}
