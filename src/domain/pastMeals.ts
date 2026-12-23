/* Whole meals a person has had before, to have again as they were: the same foods in the same amounts. A meal eaten often
 * and lately comes first; which day it was is a matter of the foods alone, so 2 rotis with dal and 3 rotis with dal are one
 * meal, offered in the amounts of the latest time. */
import type { Entry } from "../data/types.ts";
import { daysBetween } from "../lib/dates.ts";
import type { MealType } from "../nutrition/types.ts";
import { HALF_LIFE_DAYS } from "./usuals.ts";

/** One food is a suggestion of its own; a meal is at least this many. */
const MIN_FOODS = 2;

export interface PastMeal {
  /** The foods in it, so the same meal has the same key every time. */
  key: string;
  /** The latest day it was had, and what was logged then. */
  date: string;
  entries: Entry[];
  /** On how many days it was had. */
  days: number;
}

/** Whether every food of the second meal is in the first. */
const holds = (meal: string, other: string): boolean => {
  const foods = new Set(meal.split("|"));
  return other.split("|").every((id) => foods.has(id));
};

interface Input {
  entries: Entry[];
  meal: MealType;
  /** The day being logged. */
  date: string;
  today: string;
}

/** The meals had at this time of day before, the likeliest first. Nothing once the meal has food in it: it is being put together already. */
export function pastMeals({ entries, meal, date, today }: Input): PastMeal[] {
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) if (e.meal === meal) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  if (byDay.has(date)) return [];

  const found = new Map<string, PastMeal & { score: number }>();
  for (const [day, eaten] of byDay) {
    const foods = [...new Set(eaten.map((e) => e.foodId))].sort();
    if (foods.length < MIN_FOODS || day > today) continue;
    const key = foods.join("|");
    const score = 0.5 ** (daysBetween(day, today) / HALF_LIFE_DAYS);
    const have = found.get(key);
    if (!have) found.set(key, { key, date: day, entries: eaten, days: 1, score });
    else found.set(key, { ...(day > have.date ? { ...have, date: day, entries: eaten } : have), days: have.days + 1, score: have.score + score });
  }
  const ranked = [...found.values()].sort((a, b) => b.score - a.score || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  // "Roti and dal" beside "roti, dal and curd" is no choice: of two meals where one holds the other, the likelier stays.
  const kept: PastMeal[] = [];
  for (const { key, date: day, entries: eaten, days } of ranked) {
    if (!kept.some((k) => holds(k.key, key) || holds(key, k.key))) kept.push({ key, date: day, entries: eaten, days });
  }
  return kept;
}
