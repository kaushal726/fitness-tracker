import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import { MEAL_LABELS, MEAL_ORDER } from "../../domain/meals.ts";
import { formatNumber } from "../../lib/format.ts";
import type { MealType } from "../../nutrition/types.ts";
import styles from "./MealTabs.module.css";

interface Props {
  selected: MealType;
  /** Calories eaten in each meal. */
  calories: Record<MealType, number>;
  /** Ties each tab to the panel it shows. */
  panelId: string;
  onSelect: (meal: MealType) => void;
}

/** The day's meals as tabs: name over what was eaten, so four fit a phone without crowding. */
export function MealTabs({ selected, calories, panelId, onSelect }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const move = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (MEAL_ORDER.indexOf(selected) + step + MEAL_ORDER.length) % MEAL_ORDER.length;
    onSelect(MEAL_ORDER[next]);
    listRef.current?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <div ref={listRef} className={styles.tabs} style={{ "--at": MEAL_ORDER.indexOf(selected) } as CSSProperties} role="tablist" aria-label="Meals" onKeyDown={move}>
      <span className={styles.marker} aria-hidden />
      {MEAL_ORDER.map((meal) => {
        const on = meal === selected;
        return (
          <button key={meal} type="button" role="tab" className={styles.tab} aria-selected={on} aria-controls={panelId} tabIndex={on ? 0 : -1} onClick={() => onSelect(meal)}>
            <span className={styles.name}>{MEAL_LABELS[meal]}</span>
            <span className={styles.kcal}><span className="num">{formatNumber(calories[meal])}</span> kcal</span>
          </button>
        );
      })}
    </div>
  );
}
