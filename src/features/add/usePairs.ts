import { useMemo } from "react";
import { useAppState } from "../../data/store.ts";
import type { LastUsed } from "../../data/types.ts";
import { todayISO } from "../../lib/dates.ts";
import type { Food, MealType } from "../../nutrition/types.ts";
import { pick } from "./discover.ts";
import { pairsFor } from "./pairs.ts";
import { useFoods } from "./useFoods.ts";

const PAIRS_SHOWN = 6;

export interface QuickPair {
  food: Food;
  portion: LastUsed;
}

/** What goes with the meal as it is right now: it changes with every food added. Empty when nothing does. */
export function usePairs(meal: MealType, date: string, lookup: (id: string) => Food | undefined): QuickPair[] {
  const { entries, lastUsed } = useAppState();
  const ready = useFoods().status === "ready";
  return useMemo(() => {
    if (!ready) return [];
    const pairs = pairsFor({ entries, meal, date, today: todayISO(), lookup }, PAIRS_SHOWN);
    return pairs.flatMap(({ food }): QuickPair[] => {
      const { portion } = pick(food, lastUsed);
      return portion ? [{ food, portion }] : [];
    });
  }, [ready, entries, lastUsed, meal, date, lookup]);
}
