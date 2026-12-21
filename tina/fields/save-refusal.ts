/**
 * Refusing a Save in TinaCMS 3.15 without leaving the form stuck.
 *
 * A `beforeSubmit` can only stop a save by throwing. Tina turns what it
 * throws into final-form's form error, and while that error stands the form
 * counts as invalid: Save stays grey until she types something, and a list
 * row (a photo, a team member, a day) will not open — „Не можете да излезете,
 * докато във формуляра има грешки.“ So the row she has to fix cannot be
 * reached. final-form keeps no form error for `undefined`, so that is what a
 * refusal throws, after showing the reason itself.
 */

/** What a collection's own `beforeSubmit` throws to refuse a save. */
export class SaveRefusal extends Error {
  constructor(readonly problems: readonly string[]) {
    super(problems.join(" "));
    this.name = "SaveRefusal";
  }
}

interface Alerts {
  alerts: { error: (message: string) => unknown };
}

/** Shows every problem in one message and stops the save. */
export function refuseSave(cms: Alerts, problems: readonly string[]): never {
  cms.alerts.error(`Промените не са запазени. ${problems.join(" ")}`);
  // See above: `undefined` stops the save but leaves no form error behind.
  // Not compatible with Tina's editorial workflow (save to a new branch and
  // open a pull request; not enabled here): its error path,
  // `getEditorialWorkflowError`, reads `err.errorCode` and would fail on
  // `undefined`. Whoever enables that workflow must change this first.
  throw undefined;
}
