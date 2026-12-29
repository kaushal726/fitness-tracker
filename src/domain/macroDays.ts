/* Protein, carbs and fat on each of the latest days, for the daily chart on the Body page. */
import type { Entry } from "../data/types.ts";
import { addDays } from "../lib/dates.ts";
import { ZERO_TOTALS } from "../nutrition/constants.ts";
import { addTotals } from "../nutrition/math.ts";
import type { NutritionTotals } from "../nutrition/types.ts";
import { PARTIAL_DAY_SHARE } from "./monthInsights.ts";

export type MacroKey = "protein" | "carbs" | "fat";
export type MacroGrams = Record<MacroKey, number>;

export const MACRO_DAYS_SHOWN = 14;

export interface MacroDay extends MacroGrams {
  date: string;
  /** "partial" is a finished day with so little logged that it looks half-done. */
  status: "empty" | "partial" | "full" | "today";
}

/** The latest `count` days, oldest first and today last, whether or not anything was logged on them. */
export function macroDays(entries: Entry[], goalCalories: number, today: string, count = MACRO_DAYS_SHOWN): MacroDay[] {
  const first = addDays(today, 1 - count);
  const byDate = new Map<string, NutritionTotals>();
  for (const e of entries) {
    if (e.date < first || e.date > today) continue;
    byDate.set(e.date, addTotals(byDate.get(e.date) ?? ZERO_TOTALS, e.nutrition));
  }
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(first, i);
    const totals = byDate.get(date);
    const { protein, carbs, fat, calories } = totals ?? ZERO_TOTALS;
    const status = !totals ? "empty" : date === today ? "today" : calories < goalCalories * PARTIAL_DAY_SHARE ? "partial" : "full";
    return { date, protein, carbs, fat, status };
  });
}
