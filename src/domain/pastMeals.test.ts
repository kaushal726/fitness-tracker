import { describe, expect, it } from "vitest";
import type { Entry } from "../data/types.ts";
import { addDays } from "../lib/dates.ts";
import { ZERO_TOTALS } from "../nutrition/constants.ts";
import type { MealType } from "../nutrition/types.ts";
import { pastMeals } from "./pastMeals.ts";

const TODAY = "2026-12-23";
let n = 0;
const had = (daysAgo: number, meal: MealType, ...foods: [id: string, quantity: number][]): Entry[] =>
  foods.map(([foodId, quantity]) => ({ id: `e${(n += 1)}`, date: addDays(TODAY, -daysAgo), at: n, meal, foodId, name: foodId, quantity, unit: "piece", portionText: "", grams: 100, nutrition: ZERO_TOTALS }));
const lunches = (entries: Entry[]) => pastMeals({ entries, meal: "lunch", date: TODAY, today: TODAY });

describe("meals to have again", () => {
  it("puts the meal had most first, in the amounts of the latest time", () => {
    const [first, second] = lunches([...had(1, "lunch", ["rice", 1], ["rajma", 1]), ...had(2, "lunch", ["roti", 3], ["dal", 1]), ...had(4, "lunch", ["dal", 2], ["roti", 2])]);
    expect(first.key).toBe("dal|roti");
    expect(first.days).toBe(2);
    expect(first.entries.map((e) => [e.foodId, e.quantity])).toEqual([["roti", 3], ["dal", 1]]);
    expect(second.key).toBe("rajma|rice");
  });

  it("offers one of two meals that differ only by an extra food", () => {
    const meals = lunches([...had(1, "lunch", ["roti", 2], ["dal", 1]), ...had(2, "lunch", ["roti", 2], ["dal", 1], ["curd", 1]), ...had(3, "lunch", ["roti", 2], ["dal", 1], ["curd", 1])]);
    expect(meals.map((m) => m.key)).toEqual(["curd|dal|roti"]);
  });

  it("lets a meal of the last few days pass one from months ago", () => {
    const old = [200, 201, 202].flatMap((d) => had(d, "lunch", ["rice", 1], ["rajma", 1]));
    expect(lunches([...old, ...had(1, "lunch", ["roti", 2], ["dal", 1])])[0].key).toBe("dal|roti");
  });

  it("offers only this meal, never a single food, and nothing once the meal has been started", () => {
    expect(lunches([...had(1, "dinner", ["roti", 2], ["dal", 1]), ...had(1, "lunch", ["rice", 1])])).toEqual([]);
    expect(lunches([...had(1, "lunch", ["roti", 2], ["dal", 1]), ...had(0, "lunch", ["curd", 1])])).toEqual([]);
  });
});
