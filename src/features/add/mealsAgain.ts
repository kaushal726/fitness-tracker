/* The past meals the add page offers, worded: the foods that still exist, and what they come to. */
import { defaultPortion, lastPortionSummary } from "../../domain/portions.ts";
import { pastMeals } from "../../domain/pastMeals.ts";
import type { Food } from "../../nutrition/types.ts";
import type { QuickPair } from "./usePairs.ts";

const SHOWN = 3;
const MIN_ITEMS = 2;

export interface MealAgain {
  key: string;
  items: QuickPair[];
  calories: number;
  /** The latest day it was had, and on how many days. */
  date: string;
  days: number;
}

export function mealsToRepeat(input: Parameters<typeof pastMeals>[0], lookup: (id: string) => Food | undefined): MealAgain[] {
  return pastMeals(input)
    .map(({ key, entries, date, days }): MealAgain => {
      let calories = 0;
      const items = entries.flatMap(({ foodId, quantity, unit }): QuickPair[] => {
        const food = lookup(foodId);
        if (!food) return [];
        // A unit the food no longer has becomes one serving: the food must not go missing from the meal.
        const portion = defaultPortion(food, { quantity, unit });
        const summary = lastPortionSummary(food, portion);
        if (!summary) return [];
        calories += summary.calories;
        return [{ food, portion }];
      });
      return { key: `${input.meal}|${key}`, items, calories, date, days };
    })
    .filter((m) => m.items.length >= MIN_ITEMS)
    .slice(0, SHOWN);
}
