/* What people eat at each meal, how much of it, and what goes with it: data/meal-foods.json, read as types.
 * Only ids are here; a food itself comes from the registry once the food data is loaded. */
import data from "../../data/meal-foods.json" with { type: "json" };
import type { Food, MealType } from "./types.ts";

/** The lists each meal has: the everyday plate, foods for a protein gap, light ones, a change from the usual, and sides. */
export type MealList = "popular" | "protein" | "light" | "change" | "sides";

interface PairRule {
  ids?: string[];
  /** Parts of an id: "paratha" is every kind of paratha. */
  like?: string[];
  /** "category/subCategory". */
  kinds?: string[];
  pairs: string[];
}

const MEALS: Record<MealType, Record<MealList, string[]>> = data.meals;
const COUNTS: Record<string, number> = data.usualCounts;
const PAIR_RULES: PairRule[] = data.goesWith;

export const kindOf = (food: Food): string => `${food.category}/${food.subCategory}`;

export const mealFoodIds = (meal: MealType, list: MealList): readonly string[] => MEALS[meal][list];

/** True when the food is in any of the meal's lists. */
export const isMealFood = (id: string, meal: MealType): boolean => Object.values(MEALS[meal]).some((ids) => ids.includes(id));

/** How many servings people take at a time: 3 idlis, 1 katori of dal. */
export const usualCount = (id: string): number => COUNTS[id] ?? 1;

/** What completes a plate with this food on it, best first. */
export function companionIds(food: Food): readonly string[] {
  const rule = PAIR_RULES.find((r) => r.ids?.includes(food.id) || r.like?.some((part) => food.id.includes(part)) || r.kinds?.includes(kindOf(food)));
  return rule?.pairs ?? [];
}

/** Every id the file names, for validation. */
export const allMealFoodIds = (): string[] => [
  ...Object.values(MEALS).flatMap((lists) => Object.values(lists).flat()),
  ...Object.keys(COUNTS),
  ...PAIR_RULES.flatMap((r) => [...(r.ids ?? []), ...r.pairs]),
];
