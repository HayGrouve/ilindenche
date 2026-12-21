import * as React from "react";
import { wrapFieldsWithMeta } from "tinacms";
import { quoted } from "./button-labels";
import { MenuScheduleNotice } from "./MenuScheduleNotice";
import {
  buildNurseryOverridesFromDays,
  carryOverClosedNotes,
  getNurseryDifferenceDays,
  parseWordMenuTable,
} from "../../src/lib/menu-parser";
import type { WeeklyMenuDay } from "../../src/lib/types";
import {
  inferWeekRangeFromDays,
  normalizeWeeklyMenuDays,
} from "./menu-defaults";

type PasteMode = "kindergarten" | "nursery";

const NOTICE_STYLE: React.CSSProperties = {
  width: "100%",
  maxWidth: "100%",
  boxSizing: "border-box",
  borderRadius: "8px",
  border: "1px solid #FCD34D",
  backgroundColor: "#FFFBEB",
  padding: "8px 10px",
  color: "#78350F",
  fontSize: "12.5px",
  lineHeight: 1.45,
  whiteSpace: "normal",
  overflowWrap: "anywhere",
};

/**
 * Custom TinaCMS field component for WeeklyMenu:
 * Lets kindergarten staff copy a 5×6 weekly menu table directly from Microsoft
 * Word and paste it here, automatically filling the week dates/period,
 * structured days, 10:00 snacks, allergens, and optional Ясла overrides.
 * Allergen warnings never block the paste and stay visible after it. Pasting
 * Детска градина again removes the Ясла differences, so a notice asks for the
 * Ясла table until it is applied.
 */
const WrappedWordMenuPasteField = wrapFieldsWithMeta(({ form, tinaForm }) => {
  const [rawText, setRawText] = React.useState<string>("");
  const [mode, setMode] = React.useState<PasteMode>("kindergarten");
  const [errors, setErrors] = React.useState<string[]>([]);
  const [warnings, setWarnings] = React.useState<string[]>([]);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  /** Days whose Ясла differences the last Детска градина paste removed. */
  const [removedNurseryDays, setRemovedNurseryDays] = React.useState<string[]>(
    []
  );

  const checkText = (text: string, unit: PasteMode) => {
    if (!text.trim()) {
      setErrors([]);
      setWarnings([]);
      return;
    }
    const parsed = parseWordMenuTable(text, unit);
    setErrors(parsed.ok ? [] : parsed.errors);
    setWarnings(parsed.ok ? parsed.warnings : []);
  };

  const handleModeChange = (nextMode: PasteMode) => {
    setMode(nextMode);
    setErrors([]);
    if (rawText.trim()) checkText(rawText, nextMode);
  };

  const handleTextChange = (nextValue: string) => {
    setRawText(nextValue);
    setStatusMessage(null);
    checkText(nextValue, mode);
  };

  const handleApply = () => {
    const parsed = parseWordMenuTable(rawText, mode);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setStatusMessage(null);
      return;
    }

    setErrors([]);
    const normalizedDays = normalizeWeeklyMenuDays(parsed.days);

    if (mode === "kindergarten") {
      const previous = form.getState().values as { days?: WeeklyMenuDay[] };
      const previousDays = Array.isArray(previous?.days) ? previous.days : [];
      const nurseryDays = getNurseryDifferenceDays(previousDays);
      const needsNurseryTable =
        nurseryDays.length > 0 || removedNurseryDays.length > 0;
      if (nurseryDays.length > 0) setRemovedNurseryDays(nurseryDays);
      form.change("days", carryOverClosedNotes(previousDays, normalizedDays));

      const range = inferWeekRangeFromDays(normalizedDays);
      if (range) {
        form.change("weekStart", range.weekStart);
        form.change("weekEnd", range.weekEnd);
        form.change("weekLabel", range.weekLabel);
      }

      setRawText("");
      const nextStep = needsNurseryTable
        ? `Поставете отново и таблицата за Ясла (Стъпка 2), преди да натиснете ${quoted("save")}.`
        : range
          ? `Натиснете ${quoted("save")}, за да публикувате.`
          : `Проверете периода по-долу и натиснете ${quoted("save")}, за да публикувате.`;
      setStatusMessage(
        `Успешно попълнихте менюто за Детска градина (${range ? range.weekLabel : "Понеделник – Петък"}). ${nextStep}`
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
        "Първо изпълнете Стъпка 1 (Детска градина), преди да добавите разликите за Ясла.",
      ]);
      setStatusMessage(null);
      return;
    }

    const merged = normalizeWeeklyMenuDays(
      buildNurseryOverridesFromDays(existingDays, normalizedDays)
    );
    form.change("days", merged);
    setRawText("");
    setRemovedNurseryDays([]);

    const diffCount = merged.filter((day) => Boolean(day.nurseryOverride)).length;
    setStatusMessage(
      diffCount > 0
        ? `Открити и попълнени са разлики за Ясла в ${diffCount} от 5 дни. Натиснете ${quoted("save")}, за да публикувате.`
        : `Не са открити разлики спрямо менюто за Детска градина. Натиснете ${quoted("save")}, за да публикувате.`
    );
  };

  const handleClear = () => {
    setRawText("");
    setErrors([]);
    setWarnings([]);
    setStatusMessage(null);
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        border: "1px solid #C8D9CE",
        borderRadius: "10px",
        backgroundColor: "#F6FAF7",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <MenuScheduleNotice form={tinaForm} />

      <p
        style={{
          margin: 0,
          maxWidth: "100%",
          fontSize: "13px",
          lineHeight: 1.45,
          color: "#132E20",
          whiteSpace: "normal",
          overflowWrap: "anywhere",
          wordBreak: "break-word",
        }}
      >
        Копирайте 5-дневната таблица (Понеделник – Петък) директно от Word и я
        поставете тук. Датите, закуската в 10:00 ч. и алергените се попълват
        автоматично.
      </p>

      <div
        role="group"
        aria-label="Стъпки за поставяне на седмично меню"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          width: "100%",
          minWidth: 0,
        }}
      >
        <button
          type="button"
          aria-pressed={mode === "kindergarten"}
          onClick={() => handleModeChange("kindergarten")}
          style={{
            width: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid #1A6340",
            backgroundColor: mode === "kindergarten" ? "#1A6340" : "#FFFFFF",
            color: mode === "kindergarten" ? "#FFFFFF" : "#132E20",
            fontSize: "12.5px",
            fontWeight: 600,
            lineHeight: 1.35,
            textAlign: "left",
            whiteSpace: "normal",
            overflowWrap: "anywhere",
            cursor: "pointer",
          }}
        >
          Стъпка 1: Детска градина (основно меню)
        </button>
        <button
          type="button"
          aria-pressed={mode === "nursery"}
          onClick={() => handleModeChange("nursery")}
          style={{
            width: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid #1A6340",
            backgroundColor: mode === "nursery" ? "#1A6340" : "#FFFFFF",
            color: mode === "nursery" ? "#FFFFFF" : "#132E20",
            fontSize: "12.5px",
            fontWeight: 600,
            lineHeight: 1.35,
            textAlign: "left",
            whiteSpace: "normal",
            overflowWrap: "anywhere",
            cursor: "pointer",
          }}
        >
          Стъпка 2: Разлики за Ясла (по избор)
        </button>
      </div>

      <textarea
        value={rawText}
        onChange={(event) => handleTextChange(event.target.value)}
        rows={6}
        placeholder={
          mode === "kindergarten"
            ? "Поставете тук копираната от Word таблица за Детска градина (5 дни × 6 колони)..."
            : "Поставете тук копираната от Word таблица за Ясла — ще се попълнят само разликите..."
        }
        style={{
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          borderRadius: "8px",
          border: errors.length > 0 ? "1.5px solid #B91C1C" : "1px solid #B7CBBF",
          backgroundColor: "#FFFFFF",
          padding: "8px 10px",
          fontSize: "12.5px",
          lineHeight: 1.45,
          fontFamily: "inherit",
          color: "#132E20",
          resize: "vertical",
        }}
      />

      {errors.length > 0 ? (
        <div
          role="alert"
          style={{
            width: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
            borderRadius: "8px",
            border: "1px solid #FECACA",
            backgroundColor: "#FEF2F2",
            padding: "8px 10px",
            color: "#991B1B",
            fontSize: "12.5px",
            lineHeight: 1.4,
            whiteSpace: "normal",
            overflowWrap: "anywhere",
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
            width: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
            borderRadius: "8px",
            border: "1px solid #BBF7D0",
            backgroundColor: "#F0FDF4",
            padding: "8px 10px",
            color: "#166534",
            fontSize: "12.5px",
            lineHeight: 1.45,
            fontWeight: 500,
            whiteSpace: "normal",
            overflowWrap: "anywhere",
          }}
        >
          {statusMessage}
        </div>
      ) : null}

      {removedNurseryDays.length > 0 ? (
        <div role="alert" style={NOTICE_STYLE}>
          <strong style={{ display: "block", marginBottom: "4px" }}>
            Разликите за Ясла са премахнати ({removedNurseryDays.join(", ")})
          </strong>
          Новата таблица за Детска градина замени и тях. Поставете отново
          таблицата за Ясла (Стъпка 2). Иначе сайтът ще показва за Ясла същото
          меню и същите алергени като за Детска градина.
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div role="status" style={NOTICE_STYLE}>
          <strong style={{ display: "block", marginBottom: "4px" }}>
            Проверете алергените ({warnings.length}):
          </strong>
          <ul style={{ margin: 0, paddingLeft: "18px", listStyle: "disc" }}>
            {warnings.map((warning, idx) => (
              <li key={`${idx}-${warning}`}>{warning}</li>
            ))}
          </ul>
          <p style={{ margin: "6px 0 0" }}>
            Поправете таблицата в Word и я поставете отново или отбележете
            алергените ръчно в „Дни от седмицата“ по-долу. Ако не сте сигурни
            какво съдържа ястието, попитайте кухнята. Ако всичко е отбелязано
            вярно, не е нужно да правите нищо.
          </p>
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          maxWidth: "100%",
        }}
      >
        <button
          type="button"
          onClick={handleApply}
          disabled={!rawText.trim()}
          style={{
            maxWidth: "100%",
            padding: "8px 14px",
            borderRadius: "999px",
            border: "none",
            backgroundColor: rawText.trim() ? "#1A6340" : "#94A3B8",
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 600,
            whiteSpace: "normal",
            overflowWrap: "anywhere",
            cursor: rawText.trim() ? "pointer" : "not-allowed",
          }}
        >
          {mode === "kindergarten"
            ? "Попълнете менюто от таблицата"
            : "Приложете разликите за Ясла"}
        </button>
        {rawText ? (
          <button
            type="button"
            onClick={handleClear}
            style={{
              maxWidth: "100%",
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
            Изчистете полето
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
