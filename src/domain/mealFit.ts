/* Which foods belong to a meal, and what part of the plate a food is. The food data says it too coarsely (every tea is
 * marked for all four meals), so a suggestion is held to these rules: no dal at breakfast, no milky coffee with lunch. */
import { isMealFood, kindOf } from "../nutrition/mealFoods.ts";
import type { Food, MealType } from "../nutrition/types.ts";

const ALL: readonly MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const MAIN: readonly MealType[] = ["lunch", "dinner"];
const LIGHT: readonly MealType[] = ["breakfast", "snack"];
const NOT_SNACK: readonly MealType[] = ["breakfast", "lunch", "dinner"];

/** By "category/subCategory", then by category alone. */
const BY_KIND: Record<string, readonly MealType[]> = {
  "drinks/lassi": ["breakfast", "lunch", "snack"],
  "drinks/alcohol": ["dinner"],
  "drinks/water": ALL,
  "drinks/soft_drink": ["lunch", "snack", "dinner"],
  "dairy/milk": ["breakfast", "snack", "dinner"],
  "protein/egg": ALL,
  "protein/sprouts": ["breakfast", "lunch", "snack"],
  "chinese/momos": ["snack", "dinner"],
  "chinese/soup": ALL.slice(1),
  "fast_food/sandwich": LIGHT,
  "snacks/sandwich": LIGHT,
};
const BY_CATEGORY: Record<string, readonly MealType[]> = {
  main_course: MAIN,
  vegetables: MAIN,
  protein: MAIN,
  chinese: MAIN,
  breakfast: ["breakfast"],
  fruits: LIGHT,
  nuts_seeds: LIGHT,
  bakery: LIGHT,
  packaged: LIGHT,
  supplements: LIGHT,
  drinks: LIGHT,
  snacks: ["snack"],
  fast_food: ["lunch", "snack", "dinner"],
  sweets: ["lunch", "snack", "dinner"],
  desserts: ["lunch", "snack", "dinner"],
  dairy: NOT_SNACK,
  condiments: NOT_SNACK,
};
/** Breads that are a breakfast by themselves. */
const BREAKFAST_BREAD = /paratha|thepla|kulcha|puri|poori/;

/** Whether people eat this food at this meal. A food of the person's own making belongs anywhere. */
export function fitsMeal(food: Food, meal: MealType): boolean {
  if (isMealFood(food.id, meal)) return true;
  if (meal === "breakfast" && food.subCategory === "roti" && BREAKFAST_BREAD.test(food.id)) return true;
  return (BY_KIND[kindOf(food)] ?? BY_CATEGORY[food.category] ?? ALL).includes(meal);
}

/** The part of a plate a food is. One of each makes a meal: with a dal on the plate, another dal is not what is missing. */
export type PlatePart = "bread" | "rice" | "dal" | "sabzi" | "meat" | "curd" | "salad" | "hotDrink";

const PARTS: Record<string, PlatePart> = {
  "main_course/roti": "bread",
  "bakery/bread": "bread",
  "bakery/toast": "bread",
  "main_course/rice": "rice",
  "main_course/biryani": "rice",
  "main_course/pulao": "rice",
  "main_course/khichdi": "rice",
  "staples/cooked_grain": "rice",
  "main_course/dal": "dal",
  "main_course/pulses": "dal",
  "main_course/kadhi": "dal",
  "main_course/sambar_rasam": "dal",
  "main_course/vegetable_curry": "sabzi",
  "main_course/dry_sabzi": "sabzi",
  "main_course/paneer": "sabzi",
  "main_course/kofta": "sabzi",
  "main_course/saag": "sabzi",
  "main_course/soya_mushroom": "sabzi",
  "main_course/chicken": "meat",
  "main_course/mutton": "meat",
  "main_course/fish": "meat",
  "main_course/seafood": "meat",
  "main_course/egg": "meat",
  "protein/chicken": "meat",
  "protein/fish": "meat",
  "dairy/curd": "curd",
  "drinks/lassi": "curd",
  "vegetables/salad": "salad",
  "drinks/tea": "hotDrink",
  "drinks/coffee": "hotDrink",
};

export const platePart = (food: Food): PlatePart | undefined => PARTS[kindOf(food)];
