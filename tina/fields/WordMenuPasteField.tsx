import * as React from "react";
import { wrapFieldsWithMeta } from "tinacms";
import {
  buildNurseryOverridesFromDays,
  parseWordMenuTable,
} from "../../src/lib/menu-parser";
import type { WeeklyMenuDay } from "../../src/lib/types";

type PasteMode = "kindergarten" | "nursery";

/**
 * Custom TinaCMS field component for WeeklyMenu:
 * Lets kindergarten staff copy a 5×6 weekly menu table directly from Microsoft
 * Word and paste it here, with live Bulgarian validation and one-click
 * population of structured days, 10:00 snacks, allergens, and Ясла overrides.
 */
const WrappedWordMenuPasteField = wrapFieldsWithMeta(({ form, input }) => {
  const [rawText, setRawText] = React.useState<string>(
    typeof input.value === "string" ? input.value : ""
  );
  const [mode, setMode] = React.useState<PasteMode>("kindergarten");
  const [errors, setErrors] = React.useState<string[]>([]);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const handleTextChange = (nextValue: string) => {
    setRawText(nextValue);
    input.onChange(nextValue);
    setStatusMessage(null);

    if (!nextValue.trim()) {
      setErrors([]);
      return;
    }

    const parsed = parseWordMenuTable(nextValue);
    if (!parsed.ok) {
      setErrors(parsed.errors);
    } else {
      setErrors([]);
    }
  };

  const handleApply = () => {
    const parsed = parseWordMenuTable(rawText);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setStatusMessage(null);
      return;
    }

    setErrors([]);

    if (mode === "kindergarten") {
      form.change("days", parsed.days);
      setStatusMessage(
        "Успешно попълнихте 5 дни за Детска градина (Понеделник – Петък). Прегледайте полетата по-долу и запазете."
      );
      return;
    }

    const currentValues = form.getState().values as {
      days?: WeeklyMenuDay[];
    };
    const existingDays = Array.isArray(currentValues?.days)
      ? currentValues.days
      : [];

    if (existingDays.length !== 5) {
      setErrors([
        "Първо попълнете 5-те дни за Детска градина, преди да заредите разликите за Ясла.",
      ]);
      setStatusMessage(null);
      return;
    }

    const merged = buildNurseryOverridesFromDays(existingDays, parsed.days);
    form.change("days", merged);

    const diffCount = merged.filter((day) => Boolean(day.nurseryOverride)).length;
    setStatusMessage(
      diffCount > 0
        ? `Открити и попълнени са разлики за Ясла в ${diffCount} от 5 дни. Прегледайте и запазете.`
        : "Не са открити разлики спрямо менюто за Детска градина."
    );
  };

  const handleClear = () => {
    setRawText("");
    input.onChange("");
    setErrors([]);
    setStatusMessage(null);
  };

  return (
    <div
      style={{
        border: "1px solid #C8D9CE",
        borderRadius: "10px",
        backgroundColor: "#F6FAF7",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.45, color: "#132E20" }}>
        Копирайте 5-дневната таблица (Понеделник – Петък × 6 колони) директно от
        Word и я поставете тук. Закуската в <strong>10ч.</strong> и алергените в{" "}
        <code>/глутен, мл. продукти/</code> се разпознават автоматично.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <button
          type="button"
          onClick={() => setMode("kindergarten")}
          style={{
            padding: "6px 12px",
            borderRadius: "999px",
            border: "1px solid #1A6340",
            backgroundColor: mode === "kindergarten" ? "#1A6340" : "#FFFFFF",
            color: mode === "kindergarten" ? "#FFFFFF" : "#132E20",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Основно меню (Детска градина)
        </button>
        <button
          type="button"
          onClick={() => setMode("nursery")}
          style={{
            padding: "6px 12px",
            borderRadius: "999px",
            border: "1px solid #1A6340",
            backgroundColor: mode === "nursery" ? "#1A6340" : "#FFFFFF",
            color: mode === "nursery" ? "#FFFFFF" : "#132E20",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Разлики за Ясла
        </button>
      </div>

      <textarea
        value={rawText}
        onChange={(event) => handleTextChange(event.target.value)}
        rows={6}
        placeholder={
          "Пон 07.12\tМакарони с масло и сирене; 10ч. Плод /глутен, мл. продукти/\tСупа...\tОсновно...\tПлод\tСледобедна закуска..."
        }
        style={{
          width: "100%",
          boxSizing: "border-box",
          borderRadius: "8px",
          border: errors.length > 0 ? "1.5px solid #B91C1C" : "1px solid #B7CBBF",
          backgroundColor: "#FFFFFF",
          padding: "8px 10px",
          fontSize: "12.5px",
          lineHeight: 1.45,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          color: "#132E20",
          resize: "vertical",
        }}
      />

      {errors.length > 0 ? (
        <div
          role="alert"
          style={{
            borderRadius: "8px",
            border: "1px solid #FECACA",
            backgroundColor: "#FEF2F2",
            padding: "8px 10px",
            color: "#991B1B",
            fontSize: "12.5px",
          }}
        >
          <strong style={{ display: "block", marginBottom: "4px" }}>
            Моля, проверете поставената таблица:
          </strong>
          <ul style={{ margin: 0, paddingLeft: "18px" }}>
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          style={{
            borderRadius: "8px",
            border: "1px solid #BBF7D0",
            backgroundColor: "#F0FDF4",
            padding: "8px 10px",
            color: "#166534",
            fontSize: "12.5px",
            fontWeight: 500,
          }}
        >
          {statusMessage}
        </div>
      ) : null}

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={handleApply}
          disabled={!rawText.trim()}
          style={{
            padding: "8px 14px",
            borderRadius: "999px",
            border: "none",
            backgroundColor: rawText.trim() ? "#1A6340" : "#94A3B8",
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 600,
            cursor: rawText.trim() ? "pointer" : "not-allowed",
          }}
        >
          {mode === "kindergarten"
            ? "Попълни дните от таблицата"
            : "Приложи разликите за Ясла"}
        </button>
        {rawText ? (
          <button
            type="button"
            onClick={handleClear}
            style={{
              padding: "8px 12px",
              borderRadius: "999px",
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              color: "#334155",
              fontSize: "12.5px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Изчисти полето
          </button>
        ) : null}
      </div>
    </div>
  );
});

export function WordMenuPasteField(props: {
  field: unknown;
  input: unknown;
  meta: unknown;
}): React.JSX.Element {
  return React.createElement(
    WrappedWordMenuPasteField,
    props as unknown as Parameters<typeof WrappedWordMenuPasteField>[0]
  );
}
