import { useId } from "react";
import type { LastUsed } from "../../data/types.ts";
import { lastPortionSummary } from "../../domain/portions.ts";
import { formatNumber } from "../../lib/format.ts";
import type { Food } from "../../nutrition/types.ts";
import { IconPlus } from "../../ui/icons";
import type { QuickPair } from "./usePairs.ts";
import styles from "./PairStrip.module.css";

interface Props {
  pairs: QuickPair[];
  onAdd: (food: Food, portion: LastUsed) => void;
}

/** "Goes with your meal": what would complete the meal, one tap each. It sits by the thumb, so the list above never moves. */
export function PairStrip({ pairs, onAdd }: Props) {
  const titleId = useId();
  return (
    <section className={styles.strip} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>Goes with your meal</h2>
      <ul className={styles.row}>
        {pairs.map(({ food, portion }) => {
          const summary = lastPortionSummary(food, portion);
          if (!summary) return null;
          return (
            <li key={food.id}>
              <button type="button" className={styles.chip} aria-label={`Add ${food.name}, ${summary.text}, ${formatNumber(summary.calories)} kcal`} onClick={() => onAdd(food, portion)}>
                <IconPlus className={styles.icon} aria-hidden />
                <span className={styles.name}>{food.name}</span>
                <span className="num">{formatNumber(summary.calories)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
