import { cleanEmail, isEmail } from "../../src/lib/types";

/** Tina `ui.validate` for a required email field: exactly one address. */
export function validateEmail(value: unknown): string | undefined {
  const email = typeof value === "string" ? cleanEmail(value) : "";
  if (!email) return "Попълнете електронна поща.";
  if (isEmail(email)) return undefined;
  return (email.match(/@/g) ?? []).length > 1
    ? "Въведете само един адрес на електронна поща."
    : "Проверете адреса: трябва да е като ime@primer.bg.";
}

/**
 * Trims the addresses in Настройки на сайта before saving. The editor checks a
 * field only while it is open, so a wrong address in a closed section is
 * refused here: it would stop every later update of the site.
 */
export function cleanSettingsEmails(
  values: Record<string, unknown>
): Record<string, unknown> {
  const check = (value: unknown, label: string): string => {
    const problem = validateEmail(value);
    if (problem) throw new Error(`„${label}“: ${problem}`);
    return cleanEmail(value as string);
  };
  const dpo = values.dpo as Record<string, unknown> | null | undefined;

  return {
    ...values,
    email: check(values.email, "Официална електронна поща"),
    ...(dpo
      ? {
          dpo: {
            ...dpo,
            email: check(
              dpo.email,
              "Длъжностно лице по защита на данните – електронна поща"
            ),
          },
        }
      : {}),
  };
}
