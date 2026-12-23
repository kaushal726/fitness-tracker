/* What a person usually eats, worked out from what they logged, for the meal they are adding to.
 *
 * A food's score is how many days it was logged for that meal, each day counting less the longer ago it was (a habit
 * from last month says more than one from last year) and a little more when it fell on the same weekday as the day being
 * logged. What is already in the meal on that day is left out, and what usually comes with it is lifted: someone who has
 * logged a dosa is offered the coffee they have with it. The amount offered is the one logged most often.
 */
import type { Entry, LastUsed } from "../data/types.ts";
import { daysBetween } from "../lib/dates.ts";
import type { MealType } from "../nutrition/types.ts";
import { weekdayIndex } from "./month.ts";

/** A day's weight halves every this many days. */
export const HALF_LIFE_DAYS = 45;
/** A day of the same weekday as the one being logged counts this much more: a Sunday breakfast is not a Monday one. */
export const SAME_WEEKDAY_FACTOR = 1.3;
/** How much a food that usually comes with what is already in the meal is lifted, against how often it is eaten at all. */
export const WITH_MEAL_FACTOR = 1.5;
/** A food eaten once, long ago, says nothing about today. */
export const MIN_SCORE = 0.2;
/** Company is named as the reason only when it is at least this share of the score. */
export const PARTNER_SHARE = 0.3;
/** Days on the same weekday needed, and the share of all its days, to say a food belongs to that weekday. */
export const WEEKDAY_MIN_DAYS = 2;
export const WEEKDAY_SHARE = 0.5;

export interface Usual {
  foodId: string;
  /** The amount logged most often, lately more than long ago. */
  portion: LastUsed;
  /** How many days it was logged on. */
  days: number;
  score: number;
  /** The food already in this meal that most of its score comes from keeping company with; set only when that is a good part of it. */
  partner?: string;
  /** Eaten mostly on this weekday: at least two such days, and half of all its days. */
  weekday: boolean;
}

interface Input {
  entries: Entry[];
  /** The meal being added to; null looks at every meal at once and leaves nothing out. */
  meal: MealType | null;
  /** The day being logged: what is already in the meal on it is left out, and what usually comes with it is lifted. */
  date: string;
  /** The day the history is measured back from. */
  today: string;
}

interface FoodStats {
  /** Each day the food was logged on, with that day's weight. */
  days: Map<string, number>;
  /** How many of those days were the same weekday as the day being logged. */
  weekdayDays: Set<string>;
  portions: Map<string, { portion: LastUsed; weight: number; latest: string }>;
  latest: string;
}

/** The foods already logged for a meal on a day. */
export function foodsInMeal(entries: Entry[], meal: MealType, date: string): Set<string> {
  return new Set(entries.filter((e) => e.date === date && e.meal === meal).map((e) => e.foodId));
}

/** The foods of the last time this meal was logged, before the day being logged. */
export function foodsLastTime(entries: Entry[], meal: MealType, date: string): Set<string> {
  const last = entries.reduce((latest, e) => (e.meal === meal && e.date < date && e.date > latest ? e.date : latest), "");
  return foodsInMeal(entries, meal, last);
}

/** How much a day says about today: less the older it is, more when it is the same weekday as the day being logged. */
function dayWeight(day: string, today: string, date: string): number {
  const recency = 0.5 ** (Math.max(0, daysBetween(day, today)) / HALF_LIFE_DAYS);
  return weekdayIndex(day) === weekdayIndex(date) ? recency * SAME_WEEKDAY_FACTOR : recency;
}

function statsByFood(entries: Entry[], today: string, date: string): Map<string, FoodStats> {
  const byFood = new Map<string, FoodStats>();
  for (const e of entries) {
    const weight = dayWeight(e.date, today, date);
    const stats = byFood.get(e.foodId) ?? { days: new Map(), weekdayDays: new Set(), portions: new Map(), latest: e.date };
    stats.days.set(e.date, weight);
    if (weekdayIndex(e.date) === weekdayIndex(date)) stats.weekdayDays.add(e.date);
    if (e.date > stats.latest) stats.latest = e.date;
    const key = `${e.quantity}|${e.unit}`;
    const seen = stats.portions.get(key) ?? { portion: { quantity: e.quantity, unit: e.unit }, weight: 0, latest: e.date };
    seen.weight += weight;
    if (e.date > seen.latest) seen.latest = e.date;
    stats.portions.set(key, seen);
    byFood.set(e.foodId, stats);
  }
  return byFood;
}

const newestFirst = (a: string, b: string): number => (a < b ? 1 : a > b ? -1 : 0);

function usualPortion(stats: FoodStats): LastUsed {
  const [best] = [...stats.portions.values()].sort((a, b) => b.weight - a.weight || newestFirst(a.latest, b.latest));
  return best.portion;
}

/** For every other food, how much of its time it shared a meal with the foods already in this one (weighted like any other day), and with which. */
function withMealScores(entries: Entry[], already: Set<string>, today: string, date: string): Map<string, { lift: number; partner: string }> {
  const lifts = new Map<string, number>();
  const partners = new Map<string, Map<string, number>>();
  if (already.size === 0) return new Map();
  const byDay = new Map<string, Set<string>>();
  for (const e of entries) byDay.set(e.date, (byDay.get(e.date) ?? new Set()).add(e.foodId));
  for (const [day, foods] of byDay) {
    if (day === date) continue;
    const shared = [...already].filter((id) => foods.has(id));
    if (shared.length === 0) continue;
    const lift = dayWeight(day, today, date) * (shared.length / already.size);
    for (const id of foods) {
      if (already.has(id)) continue;
      lifts.set(id, (lifts.get(id) ?? 0) + lift);
      const own = partners.get(id) ?? new Map<string, number>();
      for (const a of shared) own.set(a, (own.get(a) ?? 0) + lift);
      partners.set(id, own);
    }
  }
  return new Map([...lifts].map(([id, lift]) => [id, { lift, partner: [...partners.get(id)!].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0] }]));
}

/** The foods this person eats for the meal, the likeliest first. */
export function usualFoods({ entries, meal, date, today }: Input): Usual[] {
  const scoped = meal === null ? entries : entries.filter((e) => e.meal === meal);
  const already = meal === null ? new Set<string>() : foodsInMeal(entries, meal, date);
  const lifts = withMealScores(scoped, already, today, date);

  const ranked: { usual: Usual; latest: string }[] = [];
  for (const [foodId, stats] of statsByFood(scoped, today, date)) {
    if (already.has(foodId)) continue;
    const company = lifts.get(foodId);
    const score = [...stats.days.values()].reduce((sum, w) => sum + w, 0) + WITH_MEAL_FACTOR * (company?.lift ?? 0);
    if (score < MIN_SCORE) continue;
    const partner = company && (WITH_MEAL_FACTOR * company.lift) / score >= PARTNER_SHARE ? company.partner : undefined;
    const weekday = stats.weekdayDays.size >= WEEKDAY_MIN_DAYS && stats.weekdayDays.size / stats.days.size >= WEEKDAY_SHARE;
    ranked.push({ usual: { foodId, portion: usualPortion(stats), days: stats.days.size, score, partner, weekday }, latest: stats.latest });
  }
  return ranked
    .sort((a, b) => b.usual.score - a.usual.score || newestFirst(a.latest, b.latest) || (a.usual.foodId < b.usual.foodId ? -1 : 1))
    .map((r) => r.usual);
}
