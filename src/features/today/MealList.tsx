import { useId, useState, type CSSProperties } from "react";
import type { Entry } from "../../data/types.ts";
import { MEAL_LABELS, MEAL_ORDER } from "../../domain/meals.ts";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { sideOf, type Side } from "../../lib/side.ts";
import { useSwipe } from "../../lib/useSwipe.ts";
import { cx } from "../../lib/cx.ts";
import type { MealType } from "../../nutrition/types.ts";
import { Card } from "../../ui/Card";
import { MealPanel } from "./MealPanel.tsx";
import { MealTabs } from "./MealTabs.tsx";
import styles from "./MealList.module.css";

interface Props {
  byMeal: Record<MealType, Entry[]>;
  /** The meal being eaten now (only when the screen is showing today). */
  currentMeal: MealType | null;
  onOpenEntry: (entry: Entry) => void;
  onAdd: (meal: MealType) => void;
}

/** The day's card, the nutrients and the water come first, so the meals arrive after them. */
const MEALS_INDEX = 3;

type MealNumbers = Record<MealType, number>;

const perMeal = (value: (meal: MealType) => number): MealNumbers => Object.fromEntries(MEAL_ORDER.map((m) => [m, value(m)])) as MealNumbers;

/**
 * The day's meals in one card, one meal at a time. It opens on the meal being eaten now, or the first with food in
 * it, and moves to a meal that food is added to, so what was just logged is never out of sight. Give it
 * `key={date}` to start afresh on each day.
 */
export function MealList({ byMeal, currentMeal, onOpenEntry, onAdd }: Props) {
  const animates = useAnimatesIn();
  const panelId = useId();
  const counts = perMeal((m) => byMeal[m].length);
  const [selected, setSelected] = useState<MealType>(() => currentMeal ?? MEAL_ORDER.find((m) => counts[m] > 0) ?? MEAL_ORDER[0]);
  const [seen, setSeen] = useState(counts);
  /** Which side the meal on show came in from; null until the first change. */
  const [from, setFrom] = useState<Side | null>(null);
  const select = (meal: MealType) => {
    if (meal === selected) return;
    setFrom(sideOf(MEAL_ORDER.indexOf(selected), MEAL_ORDER.indexOf(meal)));
    setSelected(meal);
  };
  /** The meal beside the one on show, if there is one. */
  const beside = (side: Side): MealType | undefined => MEAL_ORDER[MEAL_ORDER.indexOf(selected) + (side === "left" ? -1 : 1)];
  const swipe = useSwipe({
    canTurn: (side) => beside(side) !== undefined,
    onTurn: (side) => {
      setFrom(null); // the swipe slides it in
      setSelected(beside(side) ?? selected);
    },
  });
  // What was here when the screen appeared is not new: only food that comes after it rises into place and glows.
  const [known] = useState(() => new Set(MEAL_ORDER.flatMap((m) => byMeal[m].map((e) => e.id))));

  if (MEAL_ORDER.some((m) => counts[m] !== seen[m])) {
    setSeen(counts);
    const grown = MEAL_ORDER.filter((m) => counts[m] > seen[m]).at(-1);
    if (grown) select(grown);
  }

  return (
    <Card padded={false} className={cx(styles.card, animates && "motion-rise", "swipe-area")} style={{ "--i": MEALS_INDEX } as CSSProperties} role="region" aria-label="Meals" {...swipe}>
      <MealTabs selected={selected} calories={perMeal((m) => byMeal[m].reduce((sum, e) => sum + e.nutrition.calories, 0))} panelId={panelId} onSelect={select} />
      <div id={panelId} className={styles.panel} role="tabpanel" aria-label={MEAL_LABELS[selected]}>
        <div className="swipe-page">
          <div key={selected} className={cx(styles.page, from && `motion-from-${from}`)}>
            <MealPanel meal={selected} entries={byMeal[selected]} known={known} onSeen={(id) => known.add(id)} onOpen={onOpenEntry} onAdd={onAdd} />
          </div>
        </div>
      </div>
    </Card>
  );
}
