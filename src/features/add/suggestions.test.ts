import { describe, expect, it } from "vitest";
import { makeFoodLookup } from "../../data/selectors.ts";
import type { Entry } from "../../data/types.ts";
import { addDays } from "../../lib/dates.ts";
import { ZERO_TOTALS } from "../../nutrition/constants.ts";
import type { Food, MealType } from "../../nutrition/types.ts";
import { fitsMeal, platePart } from "../../domain/mealFit.ts";
import { popularFoods } from "../../nutrition/index.ts";
import { hashOf } from "./discover.ts";
import { pairsFor } from "./pairs.ts";
import { buildSuggestions, type SuggestionSection } from "./suggestions.ts";

const TODAY = "2026-10-21";
const lookup = makeFoodLookup([]);
const food = (id: string): Food => {
  const found = lookup(id);
  if (!found) throw new Error(`No food ${id}`);
  return found;
};
const unitOf = (id: string): string => food(id).servingOptions[0].unit;

let counter = 0;
function log(daysAgo: number, meal: MealType, foodId: string, quantity = 1, unit = unitOf(foodId)): Entry {
  counter += 1;
  return { id: `e${counter}`, date: addDays(TODAY, -daysAgo), at: counter, meal, foodId, name: foodId, quantity, unit, portionText: "", grams: 100, nutrition: ZERO_TOTALS };
}
const onDays = (days: number[], meal: MealType, foodId: string, quantity = 1, unit?: string): Entry[] => days.map((d) => log(d, meal, foodId, quantity, unit));

/** The sections made from the person's own record; what is offered beyond it is tested on its own below. */
const OWN_KINDS = ["likely", "pairs", "sabzi", "more"];
const build = (history: Entry[], extra: { favorites?: string[]; meal?: MealType } = {}): SuggestionSection[] =>
  buildAll(history, extra).filter((s) => OWN_KINDS.includes(s.kind));
const buildAll = (history: Entry[], extra: { favorites?: string[]; meal?: MealType } = {}): SuggestionSection[] =>
  buildSuggestions({ history, meal: extra.meal ?? "breakfast", date: TODAY, today: TODAY, favorites: extra.favorites ?? [], customFoods: [], lookup });
const idsOf = (section: { items: { food: Food }[] }): string[] => section.items.map((i) => i.food.id);

describe("buildSuggestions", () => {
  it("has nothing of their own to offer someone with no history", () => {
    expect(build([])).toEqual([]);
    expect(buildAll([])[0].title).toBe("Popular for breakfast");
  });

  it("puts what is usually eaten for the meal first, each with the amount usually had", () => {
    const history = [...onDays([1, 2, 3, 4, 5], "breakfast", "roti", 2), ...onDays([1, 2], "breakfast", "banana"), ...onDays([1, 2, 3], "lunch", "steamed_rice")];
    const [usual] = build(history);
    expect(usual.title).toBe("Likely for breakfast");
    expect(idsOf(usual)).toEqual(["roti", "banana"]);
    expect(usual.items[0].portion).toEqual({ quantity: 2, unit: unitOf("roti") });
  });

  it("says which meal it is for", () => {
    expect(build(onDays([1, 2], "dinner", "roti"), { meal: "dinner" })[0].title).toBe("Likely for dinner");
  });

  it("follows the meal: lunch foods do not lead the breakfast list", () => {
    const history = [...onDays([1, 2, 3], "lunch", "steamed_rice"), ...onDays([1, 2], "breakfast", "banana")];
    expect(idsOf(build(history, { meal: "breakfast" })[0])).toEqual(["banana"]);
    expect(idsOf(build(history, { meal: "lunch" })[0])).toEqual(["steamed_rice"]);
  });

  it("shows the rest of their foods below: favourites first, then what they eat at other meals", () => {
    const history = [...onDays([1, 2, 3], "breakfast", "banana"), ...onDays([1, 2, 3, 4], "lunch", "steamed_rice"), ...onDays([1, 2], "snack", "milk_tea"), ...onDays([1], "dinner", "paratha")];
    const [usual, more] = build(history, { favorites: ["rajma"] });
    expect(idsOf(usual)).toEqual(["banana"]);
    expect(more.title).toBe("More of your foods");
    // Rice belongs to lunch, so it stays out of breakfast; rajma does too, but it is starred.
    expect(idsOf(more)).toEqual(["rajma", "milk_tea", "paratha"]);
    // One tap adds each, in the amount they usually have.
    expect(more.items.every((i) => i.portion !== undefined)).toBe(true);
  });

  it("offers every food of the last time on its own row, even past the likeliest few, and the rest of them once one is added", () => {
    const habits = ["banana", "roti", "idli", "poha", "upma", "milk_tea", "omelette", "curd", "paratha"].flatMap((id) => onDays([2, 3, 4], "breakfast", id));
    const yesterday = [log(1, "breakfast", "dhokla", 2), log(1, "breakfast", "papaya")];
    const [likely] = build([...habits, ...yesterday]);
    expect(idsOf(likely)).toEqual(expect.arrayContaining(["dhokla", "papaya"]));
    expect(likely.items.find((i) => i.food.id === "dhokla")?.portion?.quantity).toBe(2);
    const [rest] = build([...habits, ...yesterday, log(0, "breakfast", "dhokla", 2)]);
    expect(idsOf(rest)).toContain("papaya");
    expect(idsOf(rest)).not.toContain("dhokla");
  });

  it("does not offer again what is already in the meal today", () => {
    const history = [...onDays([1, 2, 3], "breakfast", "banana"), ...onDays([1, 2], "breakfast", "roti"), log(0, "breakfast", "banana")];
    const sections = build(history);
    expect(sections.flatMap(idsOf)).not.toContain("banana");
    expect(idsOf(sections[0])).toEqual(["roti"]);
  });

  it("is one list called Your foods when nothing was eaten at this meal yet", () => {
    const sections = build(onDays([1, 2, 3], "lunch", "steamed_rice"), { meal: "dinner" });
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe("Your foods");
    expect(idsOf(sections[0])).toEqual(["steamed_rice"]);
  });

  it("offers the usual serving when the amount that was logged no longer fits the food", () => {
    const [usual] = build(onDays([1, 2], "breakfast", "banana", 3, "a_unit_that_is_gone"));
    expect(usual.items[0].portion).toEqual({ quantity: 1, unit: unitOf("banana") });
  });

  it("skips foods that no longer exist, and falls back to common ones when nothing else is left", () => {
    expect(idsOf(build([...onDays([1, 2, 3], "breakfast", "banana"), ...onDays([1, 2, 3, 4], "breakfast", "gone_food", 1, "serving")])[0])).toEqual(["banana"]);
    expect(buildAll(onDays([1, 2, 3], "breakfast", "gone_food", 1, "serving"))[0].title).toBe("Popular for breakfast");
  });

  it("shows no more than eight usual foods", () => {
    const ids = ["roti", "banana", "egg_boiled", "milk_tea", "steamed_rice", "protein_shake", "chicken_breast", "paneer_raw"].filter((id) => lookup(id));
    const history = ids.flatMap((id, i) => onDays(Array.from({ length: 10 - i }, (_, d) => d + 1), "breakfast", id));
    expect(build(history)[0].items.length).toBeLessThanOrEqual(8);
    expect(build(history)[0].items.length).toBe(Math.min(8, ids.length));
  });
});

describe("why a food is offered", () => {
  /** The section of foods likely for the meal, when there is one. */
  const likely = (history: Entry[], meal: MealType) => build(history, { meal }).find((section) => section.title.startsWith("Likely for"));
  const find = (history: Entry[], meal: MealType, id: string) => likely(history, meal)?.items.find((i) => i.food.id === id);

  it("brings back at lunch a dish that was eaten at breakfast, in the amount it was had", () => {
    const item = find([log(0, "breakfast", "dal_tadka", 1.5)], "lunch", "dal_tadka");
    expect(item?.reason).toEqual({ kind: "earlier", meal: "breakfast" });
    expect(item?.portion).toEqual({ quantity: 1.5, unit: unitOf("dal_tadka") });
  });

  it("does not bring back a cup of tea only because it was had at breakfast", () => {
    expect(find([log(0, "breakfast", "milk_tea")], "lunch", "milk_tea")).toBeUndefined();
  });

  it("does, once this person has shown they have tea twice a day", () => {
    const history = [...onDays([1, 2, 3, 4, 5, 6], "breakfast", "milk_tea"), ...onDays([1, 2, 3, 4, 5, 6], "snack", "milk_tea"), log(0, "breakfast", "milk_tea")];
    expect(find(history, "snack", "milk_tea")?.reason).toEqual({ kind: "earlier", meal: "breakfast" });
  });

  it("stops offering a dish that this person never eats twice in a day", () => {
    const history = [...onDays([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "breakfast", "dal_tadka"), log(0, "breakfast", "dal_tadka")];
    expect(find(history, "lunch", "dal_tadka")).toBeUndefined();
  });

  it("offers what was left from last night to someone who eats leftovers", () => {
    const history = [...onDays([1, 2, 3, 4, 5, 6, 7, 8, 9], "dinner", "dal_tadka"), ...onDays([1, 2, 3, 4, 5, 6, 7, 8], "lunch", "dal_tadka")];
    expect(find(history, "lunch", "dal_tadka")?.reason).toEqual({ kind: "yesterday" });
  });

  it("names the food it goes with", () => {
    const history = [...onDays([1, 2, 3, 4, 5], "breakfast", "idli", 3), ...onDays([1, 2, 3, 4, 5], "breakfast", "sambar"), ...onDays([6, 7, 8, 9, 10, 11, 12], "breakfast", "poha"), log(0, "breakfast", "idli", 3)];
    const sambar = find(history, "breakfast", "sambar");
    expect(sambar?.reason?.kind).toBe("with");
    expect(sambar?.reason && sambar.reason.kind === "with" && sambar.reason.food.id).toBe("idli");
  });

  it("says when a food belongs to this weekday", () => {
    const wednesdays = [7, 14, 21, 28];
    const history = [...onDays(wednesdays, "breakfast", "upma"), ...onDays([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13], "breakfast", "poha")];
    expect(find(history, "breakfast", "upma")?.reason).toEqual({ kind: "weekday", date: TODAY });
  });

  it("says nothing extra about a food that is simply usual", () => {
    expect(find(onDays([1, 2, 3, 4, 5, 6], "breakfast", "poha"), "breakfast", "poha")?.reason).toBeUndefined();
  });

  it("puts a carried-over dish among the usual ones by how likely it is", () => {
    const history = [...onDays([1, 2, 3, 4, 5, 6, 7, 8], "lunch", "roti", 2), log(0, "breakfast", "dal_tadka")];
    const ids = idsOf(likely(history, "lunch")!);
    expect(ids).toContain("roti");
    expect(ids).toContain("dal_tadka");
  });
});


describe("what is offered beyond what was logged", () => {
  const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
  const wide = (history: Entry[], extra: Partial<Parameters<typeof buildSuggestions>[0]> = {}, meal: MealType = "breakfast") =>
    buildSuggestions({ history, meal, date: TODAY, today: TODAY, favorites: [], customFoods: [], lookup, popular: popularFoods(), ...extra });
  const titled = (sections: SuggestionSection[], start: string) => sections.find((s) => s.title.startsWith(start));

  it("offers the common foods for the meal, each a tap from being added in the amount people take", () => {
    const popular = titled(wide([]), "Popular for breakfast")!;
    expect(popular.items.every((i) => i.portion !== undefined)).toBe(true);
    expect(popular.items.find((i) => i.food.id === "idli")?.portion?.quantity).toBe(3);
    // The amount they last had wins over the common one.
    const again = titled(wide([], { lastUsed: { idli: { quantity: 5, unit: unitOf("idli") } } }), "Popular")!;
    expect(again.items.find((i) => i.food.id === "idli")?.portion?.quantity).toBe(5);
  });

  it("offers a food only at the meals people eat it, and never a raw ingredient", () => {
    const history = [...onDays([1, 2, 3], "lunch", "dal_tadka"), ...onDays([1, 2, 3], "breakfast", "milk_tea"), ...onDays([1, 2], "snack", "samosa")];
    for (const meal of MEALS) {
      for (const { food: f } of [...wide([], {}, meal), ...wide(history, {}, meal)].flatMap((s) => s.items)) {
        expect(fitsMeal(f, meal) || f.category === "condiments", `${f.name} at ${meal}`).toBe(true);
        expect(f.name).not.toMatch(/\b(raw|powder|flour)\b/i);
        expect(["raw", "leafy", "gourd", "root"]).not.toContain(f.subCategory);
      }
    }
    expect(wide(history, {}, "lunch").flatMap(idsOf)).not.toContain("milk_tea");
    expect(wide(history, {}, "breakfast").flatMap(idsOf)).not.toContain("dal_tadka");
  });

  it("puts no food on the page twice, and leaves out what is already in the meal", () => {
    for (const meal of MEALS) {
      const ids = wide([...onDays([1, 2, 3], meal, "banana"), ...onDays([1, 2], "dinner", "aloo_gobi"), log(0, meal, "egg_boiled")], {}, meal).flatMap(idsOf);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain("egg_boiled");
    }
  });

  it("does not offer meat to someone who has logged enough without any", () => {
    const veg = onDays([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "lunch", "steamed_rice");
    expect(wide(veg, {}, "lunch").flatMap((s) => s.items).filter((i) => i.food.foodType === "non_vegetarian")).toEqual([]);
    expect(wide([], {}, "lunch").flatMap(idsOf)).toContain("chicken_curry");
  });

  it("has a protein section only when the day is short of protein", () => {
    expect(titled(wide([], { remaining: { calories: 900, protein: 5 } }), "High protein")).toBeUndefined();
    const section = titled(wide([], { remaining: { calories: 900, protein: 60 } }, "lunch"), "High protein")!;
    for (const { food: f } of section.items) expect(f.nutritionPerServing.protein).toBeGreaterThanOrEqual(5);
  });

  it("puts what the day has no room for last", () => {
    const names = idsOf(titled(wide([], { remaining: { calories: 100, protein: 0 } }), "Popular")!);
    expect(names.indexOf("banana")).toBeLessThan(names.includes("aloo_paratha") ? names.indexOf("aloo_paratha") : Infinity);
  });

  it("leans towards the cuisine this person eats", () => {
    const place = (history: Entry[]) => idsOf(titled(wide(history), "Popular")!).indexOf("masala_dosa");
    expect(place(onDays([1, 2, 3, 4, 5], "breakfast", "idli", 3))).toBeLessThan(place([]));
  });

  it("changes from day to day and not within a day", () => {
    expect(hashOf("2026-11-04|roti")).toBe(hashOf("2026-11-04|roti"));
    const change = (date: string) => idsOf(titled(wide([], { date }), "Something different")!);
    expect(change("2026-11-04")).toEqual(change("2026-11-04"));
    expect(change("2026-11-04")).not.toEqual(change("2026-11-05"));
  });
});

describe("what goes with the plate", () => {
  const pairs = (entries: Entry[], meal: MealType) => pairsFor({ entries, meal, date: TODAY, today: TODAY, lookup }, 6);
  const ids = (entries: Entry[], meal: MealType) => pairs(entries, meal).map((p) => p.food.id);

  it("completes the plate, and offers nothing for an empty one", () => {
    expect(ids([], "lunch")).toEqual([]);
    expect(ids([log(0, "lunch", "roti")], "lunch").slice(0, 2)).toEqual(["dal_tadka", "mix_veg"]);
    expect(ids([log(0, "breakfast", "idli")], "breakfast").slice(0, 2)).toEqual(["sambar", "coconut_chutney"]);
  });

  it("does not offer a part the plate already has", () => {
    const parts = pairs([log(0, "lunch", "roti"), log(0, "lunch", "rajma")], "lunch").map((p) => platePart(p.food));
    expect(parts).not.toContain("dal");
    expect(parts).not.toContain("bread");
    expect(parts).toContain("sabzi");
  });

  it("puts what they have really had with it first, however unusual", () => {
    const history = [...onDays([1, 2, 3], "lunch", "roti"), ...onDays([1, 2, 3], "lunch", "omelette"), log(0, "lunch", "roti")];
    expect(ids(history, "lunch")[0]).toBe("omelette");
  });

  it("offers their own dal in place of the common one", () => {
    const history = [...onDays([1, 2, 3], "dinner", "moong_dal"), log(0, "lunch", "roti")];
    expect(ids(history, "lunch")[0]).toBe("moong_dal");
    expect(ids(history, "lunch")).not.toContain("dal_tadka");
  });
});

describe("their sabzis and what they eat most", () => {
  const SABZIS = ["aloo_gobi", "bhindi_masala", "mix_veg"];
  const sections = (history: Entry[], meal: MealType) => build(history, { meal });
  const sabzi = (history: Entry[], meal: MealType) => sections(history, meal).find((s) => s.title === "Your sabzis");

  it("brings back the sabzis they eat most, for lunch and dinner", () => {
    const history = [...onDays([1, 2, 3, 4, 5], "lunch", "aloo_gobi"), ...onDays([2, 4], "dinner", "bhindi_masala"), ...onDays([1, 2, 3], "breakfast", "banana")];
    // Each is on the page once: the one eaten at lunch is already under Likely for lunch.
    expect(idsOf(sabzi(history, "lunch")!)).toEqual(["bhindi_masala"]);
    expect(idsOf(sections(history, "lunch")[0])).toContain("aloo_gobi");
    expect(idsOf(sabzi(history, "dinner")!)).toEqual(["aloo_gobi"]);
    expect(sabzi(history, "breakfast")).toBeUndefined();
    expect(sabzi(history, "lunch")!.items.every((i) => i.portion !== undefined)).toBe(true);
  });

  it("has no sabzi section for someone who has not eaten one, and no sabzi twice on the page", () => {
    expect(sabzi(onDays([1, 2, 3], "lunch", "steamed_rice"), "lunch")).toBeUndefined();
    const ids = sections([...onDays([1, 2, 3], "lunch", SABZIS[0]), ...onDays([1, 2], "dinner", SABZIS[2])], "lunch").flatMap(idsOf);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("says how many days lately a food was eaten, once it is a lot", () => {
    const history = [...onDays([1, 2, 3, 4], "lunch", "steamed_rice"), ...onDays([1], "lunch", "roti")];
    const more = sections(history, "dinner").find((s) => /your foods/i.test(s.title))!;
    expect(more.items.find((i) => i.food.id === "steamed_rice")?.reason).toEqual({ kind: "often", days: 4 });
    expect(more.items.find((i) => i.food.id === "roti")?.reason).toBeUndefined();
  });
});
