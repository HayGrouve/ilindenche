import type { BuildingChoice } from "@/lib/types";

/**
 * „Сграда“ labels for a field that can also mean both buildings (a closure,
 * a specialist). Client-safe: no zod.
 */
export const BUILDING_CHOICE_LABELS: Readonly<Record<BuildingChoice, string>> = {
  both: "Сграда 1 и Сграда 2",
  "building-1": "Сграда 1",
  "building-2": "Сграда 2",
};
