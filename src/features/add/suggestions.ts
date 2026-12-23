/* What the add page offers before anything is typed: the foods likely for the meal, each one a tap away from being added as
 * it is, and why; what goes with the food already in it; the rest of the person's own foods that belong to this meal; and
 * then what people commonly eat at it.
 *
 * "Likely" comes from four things in the person's own days: what they usually eat for the meal, what they already ate today
 * (a dish cooked in the morning is on the plate again at lunch), what they ate yesterday (leftovers), and what usually
 * comes with what is already in the meal. A food that two of them point at is offered once, under the most telling reason.
 */
import type { Entry, LastUsed } from "../../data/types.ts";
import { carryOvers, type Carry } from "../../domain/carryOver.ts";
import { MEAL_LABELS } from "../../domain/meals.ts";
import { defaultPortion, lastPortionSummary } from "../../domain/portions.ts";
import { DEFAULT_REPEAT_CHANCE, repeatChance } from "../../domain/repeatChance.ts";
import { foodsInMeal, foodsLastTime, usualFoods, type Usual } from "../../domain/usuals.ts";
import type { Food, MealType } from "../../nutrition/types.ts";
import { daysEatenIn, OFTEN_DAYS } from "../../domain/lately.ts";
import { fitsMeal } from "../../domain/mealFit.ts";
import { fromList, isSabzi, leftOut, moreSabziFor, pick, proteinFor, SABZI_MEALS, tasteOf, type DiscoverInput, type Pick } from "./discover.ts";
import { pairsFor } from "./pairs.ts";

/** A kind of food this likely to come back is one that is cooked once and kept. */
const COOKED_TO_KEEP = 0.2;

const LIKELY_SHOWN = 8;
const PAIRS_SHOWN = 5;
const SABZI_SHOWN = 8;
const OTHERS_SHOWN = 12;
const POPULAR_SHOWN = 12;
const PROTEIN_SHOWN = 6;
const LIGHT_SHOWN = 6;
const MORE_SABZI_SHOWN = 6;
const CHANGE_SHOWN = 6;

/** Why a food is offered, when "you usually have it for this meal" is not the whole story. */
export type Reason =
  | { kind: "earlier"; meal: MealType }
  | { kind: "yesterday" }
  | { kind: "with"; food: Food }
  | { kind: "weekday"; date: string }
  /** Eaten on this many days lately. */
  | { kind: "often"; days: number };

export interface Suggestion {
  food: Food;
  /** Set when one tap can add the food as it is: the amount that is usual for the meal, or the one it was had in earlier. */
  portion?: LastUsed;
  reason?: Reason;
}

/** What a section is, for its icon and its line of explanation. */
export type SectionKind = "likely" | "pairs" | "sabzi" | "more" | "popular" | "protein" | "moreSabzi" | "light" | "change";

export interface SuggestionSection {
  kind: SectionKind;
  title: string;
  items: Suggestion[];
}

interface Input {
  /** What was logged before the page opened. */
  history: Entry[];
  meal: MealType;
  /** The day being logged. */
  date: string;
  today: string;
  favorites: string[];
  customFoods: Food[];
  lookup: (id: string) => Food | undefined;
  /** The commonly eaten foods, for sabzis beyond the ones this person eats. */
  popular?: readonly Food[];
  /** How each food was last had, for the amount one tap adds. */
  lastUsed?: Record<string, LastUsed>;
  /** What the day still has room for. */
  remaining?: { calories: number; protein: number };
}

interface Merged {
  foodId: string;
  score: number;
  days: number;
  usual?: Usual;
  carry?: Carry;
}

/** The usual foods and the carried-over ones in one list, the likeliest first. */
function rankLikely(usuals: Usual[], carries: Carry[]): Merged[] {
  const merged = new Map<string, Merged>();
  for (const usual of usuals) merged.set(usual.foodId, { foodId: usual.foodId, score: usual.score, days: usual.days, usual });
  for (const carry of carries) {
    const have = merged.get(carry.foodId);
    if (have) {
      have.score += carry.score;
      have.carry = carry;
    } else {
      merged.set(carry.foodId, { foodId: carry.foodId, score: carry.score, days: 0, carry });
    }
  }
  return [...merged.values()].sort((a, b) => b.score - a.score || b.days - a.days || (a.foodId < b.foodId ? -1 : 1));
}

function reasonFor({ carry, usual }: Merged, date: string, lookup: (id: string) => Food | undefined, keeps: boolean): Reason | undefined {
  if (carry?.kind === "earlier") return { kind: "earlier", meal: carry.from };
  // Rotis are made fresh: that there were some yesterday is not why they are offered today.
  if (carry && (keeps || !usual)) return { kind: "yesterday" };
  const partner = usual?.partner ? lookup(usual.partner) : undefined;
  if (partner) return { kind: "with", food: partner };
  return usual?.weekday ? { kind: "weekday", date } : undefined;
}

export function buildSuggestions({ history, meal, date, today, favorites, customFoods, lookup, popular = [], lastUsed = {}, remaining }: Input): SuggestionSection[] {
  const toFoods = (ids: string[]): Food[] => ids.map(lookup).filter((f): f is Food => f !== undefined);
  const priorOf = (id: string): number => {
    const food = lookup(id);
    if (!food) return DEFAULT_REPEAT_CHANCE;
    // On a guess alone, a food comes back only at a meal it belongs to.
    return fitsMeal(food, meal) ? repeatChance(food.category, food.subCategory) : 0;
  };

  // The likeliest few, and everything they had at this meal the last time, each food on its own row.
  const lastTime = foodsLastTime(history, meal, date);
  // A food that was deleted is still in the history: it is looked up first, so it cannot leave a gap or an empty list.
  const likely = rankLikely(usualFoods({ entries: history, meal, date, today }), carryOvers({ entries: history, meal, date, priorOf }))
    .flatMap((m): Suggestion[] => {
      const food = lookup(m.foodId);
      if (!food) return [];
      // What was eaten earlier today is offered in that amount; otherwise the amount that is usual for the meal.
      const amount = defaultPortion(food, m.carry?.kind === "earlier" ? m.carry.portion : (m.usual?.portion ?? m.carry?.portion));
      return [{ food, portion: lastPortionSummary(food, amount) ? amount : undefined, reason: reasonFor(m, date, lookup, repeatChance(food.category, food.subCategory) >= COOKED_TO_KEEP) }];
    })
    .filter(({ food }, index) => index < LIKELY_SHOWN || lastTime.has(food.id));

  const shown = new Set(likely.map((s) => s.food.id));
  const inMeal = foodsInMeal(history, meal, date);
  const usualOverall = usualFoods({ entries: history, meal: null, date, today });
  const usualPortionOf = new Map(usualOverall.map((u) => [u.foodId, u.portion]));
  const daysLately = daysEatenIn(history, today);
  /** A food of theirs, in the amount they usually have, with how much of it they have been eating when that is a lot. */
  const own = (food: Food): Suggestion => {
    const amount = defaultPortion(food, usualPortionOf.get(food.id) ?? lastUsed[food.id]);
    const days = daysLately.get(food.id) ?? 0;
    return { food, portion: lastPortionSummary(food, amount) ? amount : undefined, reason: days >= OFTEN_DAYS ? { kind: "often", days } : undefined };
  };
  const fresh = (food: Food | undefined): food is Food => food !== undefined && !shown.has(food.id) && !inMeal.has(food.id);

  // What completes the plate, when something is on it.
  const pairs = pairsFor({ entries: history, meal, date, today, lookup }, PAIRS_SHOWN + shown.size)
    .filter(({ food }) => !shown.has(food.id))
    .slice(0, PAIRS_SHOWN)
    .map(({ food, goesWith }): Suggestion => ({ ...pick(food, { ...lastUsed, ...Object.fromEntries(usualPortionOf) }), reason: { kind: "with", food: goesWith } }));
  for (const p of pairs) shown.add(p.food.id);

  // The sabzis they eat most, for the meals sabzi belongs to.
  const sabzi = SABZI_MEALS.includes(meal)
    ? toFoods(usualOverall.map((u) => u.foodId)).filter((f) => isSabzi(f) && fresh(f)).slice(0, SABZI_SHOWN).map(own)
    : [];
  for (const s of sabzi) shown.add(s.food.id);

  // Then the rest of what they eat and drink that belongs to this meal, the most eaten first. The foods they marked as
  // favourites come ahead of them, whatever the meal: a star is a wish to see it.
  const starred = new Set(favorites);
  const others = toFoods([...new Set([...favorites, ...usualOverall.map((u) => u.foodId), ...customFoods.map((f) => f.id)])])
    .filter((f) => fresh(f) && (starred.has(f.id) || fitsMeal(f, meal)))
    .slice(0, OTHERS_SHOWN)
    .map(own);

  // Beyond their own foods: what people eat at this meal, nothing twice on the page.
  const skip = new Set([...shown, ...others.map((s) => s.food.id), ...inMeal]);
  const discover: DiscoverInput = { lookup, meal, seed: date, skip, leftOut: leftOut(history, lookup), taste: tasteOf(history, lookup), lastUsed, remaining };
  const take = (picks: Pick[]): Suggestion[] => {
    for (const p of picks) skip.add(p.food.id);
    return picks;
  };
  const label = MEAL_LABELS[meal].toLowerCase();
  const common = take(fromList("popular", discover, POPULAR_SHOWN));
  const protein = take(proteinFor(discover, PROTEIN_SHOWN));
  const moreSabzi = sabzi.length > 0 ? take(moreSabziFor(discover, popular, MORE_SABZI_SHOWN)) : [];
  const light = take(fromList("light", discover, LIGHT_SHOWN));
  const change = take(fromList("change", discover, CHANGE_SHOWN));

  const all: SuggestionSection[] = [
    { kind: "likely", title: `Likely for ${label}`, items: likely },
    { kind: "pairs", title: "Goes with your meal", items: pairs },
    { kind: "sabzi", title: "Your sabzis", items: sabzi },
    { kind: "more", title: likely.length > 0 || sabzi.length > 0 ? "More of your foods" : "Your foods", items: others },
    { kind: "popular", title: `Popular for ${label}`, items: common },
    { kind: "protein", title: `High protein for ${label}`, items: protein },
    { kind: "moreSabzi", title: "More sabzi to try", items: moreSabzi },
    { kind: "light", title: `Light and healthy for ${label}`, items: light },
    { kind: "change", title: `Something different for ${label}`, items: change },
  ];
  return all.filter((section) => section.items.length > 0);
}
