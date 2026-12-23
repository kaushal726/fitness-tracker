/* Foods to offer before anything is typed, beyond what a person has logged: what people eat at this meal (nutrition/
 * mealFoods.ts), put in order for this person and this day. Every choice is by a rule, so it is the same on a phone and in
 * a test, and it does not change when the page opens again on the same day.
 */
import type { Entry, LastUsed } from "../../data/types.ts";
import { defaultPortion, lastPortionSummary } from "../../domain/portions.ts";
import { mealFoodIds, usualCount, type MealList } from "../../nutrition/mealFoods.ts";
import type { Food, FoodType, MealType } from "../../nutrition/types.ts";

/** A protein gap is worth a section from this many grams. */
export const PROTEIN_GAP_G = 15;
/** However little room the day has left, a food up to this many calories is not too much. */
const MIN_ROOM_KCAL = 200;
/** Enough days of logging to say what someone does not eat. */
const DIET_MIN_ENTRIES = 12;
/** Cuisines that say nothing about a person's taste. */
const ANYONES_CUISINE = new Set(["pan_indian", "global"]);
/** A food of a cuisine that makes up all of what someone eats moves up this many places; of a tenth of it, a tenth of that. */
const TASTE_PLACES = 12;
/** How far a food may move from day to day, so a list is not the same every morning. */
const DAILY_PLACES: Record<MealList, number> = { popular: 0, protein: 4, light: 6, change: Infinity, sides: 0 };

/** A number from a text, the same every time: a day's choice of foods does not change when the page opens again. */
export function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Lookup = (id: string) => Food | undefined;

/** The kinds of food this person has never logged, once there is enough logged to say: no meat, then no eggs either. */
export function leftOut(history: Entry[], lookup: Lookup): Set<FoodType> {
  const kinds = history.map((e) => lookup(e.foodId)?.foodType).filter((t): t is FoodType => t !== undefined);
  const out = new Set<FoodType>();
  if (kinds.length < DIET_MIN_ENTRIES) return out;
  if (!kinds.includes("non_vegetarian")) out.add("non_vegetarian");
  if (out.has("non_vegetarian") && !kinds.includes("eggetarian")) out.add("eggetarian");
  return out;
}

/** How much of what this person eats is of each regional cuisine, 0 to 1. */
export function tasteOf(history: Entry[], lookup: Lookup): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { foodId } of history) {
    const cuisine = lookup(foodId)?.cuisine;
    if (cuisine && !ANYONES_CUISINE.has(cuisine)) counts.set(cuisine, (counts.get(cuisine) ?? 0) + 1);
  }
  return new Map([...counts].map(([cuisine, n]) => [cuisine, n / history.length]));
}

export interface Pick {
  food: Food;
  portion?: LastUsed;
}

export interface DiscoverInput {
  lookup: Lookup;
  meal: MealType;
  /** Changes what is offered from day to day. */
  seed: string;
  /** Not offered: already in the meal, or already on the page. */
  skip: Set<string>;
  leftOut: Set<FoodType>;
  taste: Map<string, number>;
  lastUsed: Record<string, LastUsed>;
  /** What the day still has room for, when it is known. */
  remaining?: { calories: number; protein: number };
}

/** One tap adds the food in the amount it was last had, or as much as people usually take. A food whose serving cannot be worded is left to the amount page. */
export function pick(food: Food, lastUsed: Record<string, LastUsed>): Pick {
  const amount = defaultPortion(food, lastUsed[food.id] ?? { quantity: usualCount(food.id), unit: food.servingOptions[0]?.unit });
  return { food, portion: lastPortionSummary(food, amount) ? amount : undefined };
}

const caloriesOf = ({ food, portion }: Pick): number => lastPortionSummary(food, portion)?.calories ?? food.nutritionPerServing.calories;

/**
 * Foods from one of the meal's lists, in the list's own order (the commonest first) moved a little by what this person's
 * food is like and, for lists that should not be the same every day, by the day. What the day has no room for goes last.
 */
export function fromList(list: MealList, input: DiscoverInput, count: number): Pick[] {
  const { lookup, meal, seed, skip, taste, lastUsed, remaining } = input;
  const room = remaining ? Math.max(MIN_ROOM_KCAL, remaining.calories) : Infinity;
  const ids = mealFoodIds(meal, list);
  const moves = Math.min(DAILY_PLACES[list], ids.length);
  return ids
    .flatMap((id, place) => {
      const food = lookup(id);
      if (!food || skip.has(id) || input.leftOut.has(food.foodType)) return [];
      const picked = pick(food, lastUsed);
      const byDay = moves > 0 ? hashOf(`${seed}|${list}|${id}`) % (moves + 1) : 0;
      const tooMuch = caloriesOf(picked) > room ? ids.length : 0;
      return [{ picked, rank: (DAILY_PLACES[list] === Infinity ? 0 : place) + byDay - TASTE_PLACES * (taste.get(food.cuisine) ?? 0) + tooMuch }];
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count)
    .map(({ picked }) => picked);
}

/** Foods that help close the day's protein gap. Nothing when there is none. */
export function proteinFor(input: DiscoverInput, count: number): Pick[] {
  return input.remaining && input.remaining.protein >= PROTEIN_GAP_G ? fromList("protein", input, count) : [];
}

/** Sabzi: vegetable dishes, paneer dishes and koftas. */
const SABZI_KINDS = new Set(["vegetable_curry", "dry_sabzi", "paneer", "kofta", "saag"]);
export const isSabzi = (f: Food): boolean => f.category === "main_course" && SABZI_KINDS.has(f.subCategory);
/** "More sabzi" is drawn from this many of the commonest ones, so it never turns up one nobody knows. */
const COMMON_SABZIS = 16;
/** The meals a sabzi belongs to. */
export const SABZI_MEALS: readonly MealType[] = ["lunch", "dinner"];

/** Other commonly eaten sabzis for someone who eats sabzi: a different few each day. */
export function moreSabziFor(input: DiscoverInput, popular: readonly Food[], count: number): Pick[] {
  return popular
    .filter(isSabzi)
    .slice(0, COMMON_SABZIS)
    .filter((f) => !input.skip.has(f.id) && !input.leftOut.has(f.foodType))
    .sort((a, b) => hashOf(`${input.seed}|sabzi|${a.id}`) - hashOf(`${input.seed}|sabzi|${b.id}`))
    .slice(0, count)
    .map((f) => pick(f, input.lastUsed));
}
