/* What goes with the food already on the plate. What this person has had with it before comes first; then the common pairs
 * (nutrition/mealFoods.ts), dal and sabzi for a roti, sambar for an idli, with their own dal or sabzi in place of the
 * common one. */
import type { Entry } from "../../data/types.ts";
import { fitsMeal, platePart, type PlatePart } from "../../domain/mealFit.ts";
import { usualFoods } from "../../domain/usuals.ts";
import { companionIds } from "../../nutrition/mealFoods.ts";
import type { Food, MealType } from "../../nutrition/types.ts";
import { leftOut } from "./discover.ts";

/** These stand for "a dal", "a sabzi": the one this person eats most takes their place. Any other pair is that very food. */
const STANDS_FOR_ITS_KIND = new Set(["dal_tadka", "mix_veg", "chicken_curry", "milk_tea", "south_indian_filter_coffee"]);

export interface Pair {
  food: Food;
  /** The food on the plate it goes with. */
  goesWith: Food;
}

interface Input {
  entries: Entry[];
  meal: MealType;
  date: string;
  today: string;
  lookup: (id: string) => Food | undefined;
}

/** The latest food added leads: its companions come first, then those of the food before it. Nothing for an empty plate. */
export function pairsFor({ entries, meal, date, today, lookup }: Input, count: number): Pair[] {
  const plate = entries
    .filter((e) => e.date === date && e.meal === meal)
    .sort((a, b) => b.at - a.at)
    .flatMap((e) => lookup(e.foodId) ?? []);
  if (plate.length === 0) return [];

  const filled = new Set(plate.map(platePart));
  const taken = new Set(plate.map((f) => f.id));
  const avoided = leftOut(entries, lookup);
  const theirs = usualFoods({ entries, meal: null, date, today }).flatMap((u) => lookup(u.foodId) ?? []);
  const ownFor = (part: PlatePart): Food | undefined => theirs.find((f) => platePart(f) === part && fitsMeal(f, meal));

  const pairs: Pair[] = [];
  for (const { foodId, partner } of usualFoods({ entries, meal, date, today })) {
    const food = lookup(foodId);
    const goesWith = partner ? lookup(partner) : undefined;
    if (!food || !goesWith || taken.has(foodId)) continue;
    pairs.push({ food, goesWith });
    taken.add(foodId);
    filled.add(platePart(food));
  }
  for (const goesWith of new Set(plate)) {
    for (const id of companionIds(goesWith)) {
      const common = lookup(id);
      if (!common) continue;
      const part = platePart(common);
      const food = (part && STANDS_FOR_ITS_KIND.has(id) && ownFor(part)) || common;
      const belongs = food.category === "condiments" || fitsMeal(food, meal);
      if (!belongs || taken.has(food.id) || avoided.has(food.foodType) || (part && filled.has(part))) continue;
      pairs.push({ food, goesWith });
      taken.add(food.id);
      if (part) filled.add(part);
    }
  }
  return pairs.slice(0, count);
}
