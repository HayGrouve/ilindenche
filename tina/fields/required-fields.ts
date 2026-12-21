/**
 * Required fields in the CMS: a visible „*“ after the label, a Bulgarian
 * message under a field she has emptied, and a check on Save that names every
 * required field still empty, also inside list items.
 *
 * The Save check is the one that counts. TinaCMS 3.15 does not check a field
 * of a new form until she types in it, so „Save“ stays enabled on a blank
 * form, and Tina's own message is the English „Required“.
 */

/** Added to the label of a required field in the form (not in lists). */
export const REQUIRED_LABEL_MARK = " *";

export const REQUIRED_FIELD_MESSAGE = "Това поле е задължително.";

/** The parts of a Tina field definition the checks read. */
export interface FieldShape {
  name: string;
  type: string;
  label?: string | false;
  required?: boolean;
  list?: boolean;
  fields?: readonly FieldShape[];
  ui?: {
    label?: string;
    component?: unknown;
    validate?: (...args: never[]) => unknown;
    [key: string]: unknown;
  };
}

/** What final-form tells a field-level validator about the field. */
interface FieldMeta {
  modified?: boolean;
  touched?: boolean;
}

type Validate = (
  value: unknown,
  allValues: Record<string, unknown>,
  meta: unknown,
  field: unknown
) => string | undefined | void;

export function isBlankValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function plainLabel(field: FieldShape): string {
  const label = typeof field.label === "string" ? field.label : field.name;
  return label.endsWith(REQUIRED_LABEL_MARK)
    ? label.slice(0, -REQUIRED_LABEL_MARK.length)
    : label;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Labels of the required fields that are still empty, in form order:
 * „Заглавие на албума“, „Снимки в албума (№ 2) › Снимка“.
 */
export function findMissingRequiredFields(
  fields: readonly FieldShape[],
  values: unknown,
  prefix = ""
): string[] {
  const record = asRecord(values);
  return fields.flatMap((field) => {
    const label = `${prefix}${plainLabel(field)}`;
    const value = record[field.name];

    if (field.type === "object" && field.fields) {
      if (field.list) {
        const items = Array.isArray(value) ? value : [];
        return items.flatMap((item, index) =>
          findMissingRequiredFields(
            field.fields ?? [],
            item,
            `${label} (№ ${index + 1}) › `
          )
        );
      }
      return findMissingRequiredFields(field.fields, value, `${label} › `);
    }

    if (field.type === "rich-text") return [];
    if (field.type === "boolean") {
      return field.required && typeof value !== "boolean" ? [label] : [];
    }
    if (field.type === "number") {
      return field.required && typeof value !== "number" ? [label] : [];
    }
    return field.required && isBlankValue(value) ? [label] : [];
  });
}

/** „Моля, попълнете: „Заглавие“, „Дата“.“ or undefined when nothing is missing. */
export function describeMissingRequiredFields(
  missing: readonly string[]
): string | undefined {
  if (missing.length === 0) return undefined;
  const list = missing.map((label) => `„${label}“`).join(", ");
  return missing.length === 1
    ? `Моля, попълнете задължителното поле ${list}.`
    : `Моля, попълнете задължителните полета: ${list}.`;
}

/**
 * The field-level check for a required field: a Bulgarian message once she
 * has typed in the field and emptied it, nothing before (Save then names
 * the field). Runs the field's own check after that.
 */
export function createRequiredValidate(own?: Validate): Validate {
  return (value, allValues, meta, field) => {
    if (isBlankValue(value)) {
      const state = (meta ?? {}) as FieldMeta;
      return state.modified || state.touched ? REQUIRED_FIELD_MESSAGE : undefined;
    }
    return own?.(value, allValues, meta, field);
  };
}

const noFieldError: Validate = () => undefined;

/**
 * Marks every visible required field: „ *“ after its label in the form and
 * the Bulgarian check above (which replaces Tina's English „Required“).
 * `isHidden` tells which fields she never sees; `isFilledOnSave` which ones
 * the collection fills in itself when they are empty (no mark, no message,
 * so emptying one does not block Save).
 *
 * A required field inside a list item (a photo, a team member, a day) gets
 * the mark but never a field error: Tina treats any such error as a form
 * error she cannot see from the list, disables Save and will not open the
 * row („Не можете да излезете, докато във формуляра има грешки.“). The save
 * check names the empty field instead (see `findMissingRequiredFields`).
 */
export function withRequiredFieldUi<T extends FieldShape>(
  fields: readonly T[],
  isHidden: (field: FieldShape) => boolean,
  isFilledOnSave: (field: FieldShape) => boolean = () => false,
  insideListItem = false
): T[] {
  return fields.map((field) => {
    if (field.type === "object" && field.fields) {
      return {
        ...field,
        fields: withRequiredFieldUi(
          field.fields,
          isHidden,
          isFilledOnSave,
          insideListItem || field.list === true
        ),
      };
    }
    if (!field.required || isHidden(field) || field.type === "rich-text") {
      return field;
    }
    if (insideListItem) {
      return {
        ...field,
        ui: {
          ...field.ui,
          label: `${field.ui?.label ?? plainLabel(field)}${REQUIRED_LABEL_MARK}`,
          // Replaces Tina's own English „Required“ check as well.
          validate: noFieldError,
        },
      };
    }
    if (isFilledOnSave(field)) {
      const own = field.ui?.validate as Validate | undefined;
      return {
        ...field,
        ui: {
          ...field.ui,
          validate: (...args: Parameters<Validate>) =>
            isBlankValue(args[0]) ? undefined : own?.(...args),
        },
      };
    }
    const label = plainLabel(field);
    return {
      ...field,
      ui: {
        ...field.ui,
        label: `${field.ui?.label ?? label}${REQUIRED_LABEL_MARK}`,
        validate: createRequiredValidate(field.ui?.validate as Validate | undefined),
      },
    };
  });
}
