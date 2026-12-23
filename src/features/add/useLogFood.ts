import { useCallback } from "react";
import { buildEntry } from "../../data/entries.ts";
import { addEntry, rememberPortion, removeEntry, useAppState } from "../../data/store.ts";
import type { Entry } from "../../data/types.ts";
import { atTimeOfDay, todayISO } from "../../lib/dates.ts";
import { formatNumber } from "../../lib/format.ts";
import type { Food, MealType } from "../../nutrition/types.ts";
import { useToast } from "../../ui/Toast";

export interface LogChoice {
  quantity: number;
  unit: string;
  /** Null means "work it out from the time". */
  meal: MealType | null;
}

export interface LogItem {
  food: Food;
  choice: LogChoice;
}

/** Saves foods, with the amounts the person chose, into a day as one act: they are told once what happened, with one way back. */
export function useLogFoods(date: string) {
  const { settings } = useAppState();
  const toast = useToast();

  return useCallback(
    (items: LogItem[]): Entry[] => {
      const clock = new Date();
      const now = date === todayISO() ? clock : atTimeOfDay(date, clock);
      const entries = items.map(({ food, choice }) => {
        const entry = buildEntry({ food, quantity: choice.quantity, unit: choice.unit, meal: choice.meal, date, settings, now });
        addEntry(entry);
        rememberPortion(food.id, { quantity: choice.quantity, unit: choice.unit });
        return entry;
      });
      const what = items.length === 1 ? items[0].food.name : `${items.length} foods`;
      const kcal = entries.reduce((sum, e) => sum + e.nutrition.calories, 0);
      toast(`Added ${what} · ${formatNumber(kcal)} kcal`, { action: { label: "Undo", onClick: () => entries.forEach((e) => removeEntry(e.id)) } });
      return entries;
    },
    [date, settings, toast],
  );
}
