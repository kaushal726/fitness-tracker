import type { CSSProperties } from "react";
import { isMeasuredUnit } from "../../domain/portions.ts";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { cx } from "../../lib/cx.ts";
import { formatDayLabel } from "../../lib/dates.ts";
import { formatNumber, formatQuantity } from "../../lib/format.ts";
import { IconCheck, IconHistory, IconPlus } from "../../ui/icons";
import { FoodList } from "./FoodRow.tsx";
import type { MealAgain } from "./mealsAgain.ts";
import { SectionHead } from "./SectionHead.tsx";
import styles from "./FoodList.module.css";
import own from "./MealsAgain.module.css";
import type { QuickPair } from "./usePairs.ts";

interface Props {
  meals: MealAgain[];
  addedFoodIds: Set<string>;
  onAdd: (items: QuickPair[]) => void;
}

const whenHad = ({ date, days }: MealAgain): string => (days > 1 ? `Had on ${days} days` : formatDayLabel(date));

/** "3 Roti", "Dal Tadka" for one of it, "50 g Oats". */
function worded({ food, portion: { quantity, unit } }: QuickPair): string {
  if (isMeasuredUnit(unit)) return `${formatQuantity(quantity)} ${unit} ${food.name}`;
  return quantity === 1 ? food.name : `${formatQuantity(quantity)} ${food.name}`;
}

/** Whole meals from their own record: "3 Roti, Dal Tadka, Curd", all of it in one tap. */
export function MealsAgain({ meals, addedFoodIds, onAdd }: Props) {
  return (
    <section className={own.section} aria-label="Have it again">
      <SectionHead Icon={IconHistory} tone="green" title="Have it again" hint="Your past meals, added in one tap" count={meals.length} />
      <FoodList>
        {meals.map((meal, index) => <MealRow key={meal.key} meal={meal} index={index} added={meal.items.every(({ food }) => addedFoodIds.has(food.id))} onAdd={onAdd} />)}
      </FoodList>
    </section>
  );
}

function MealRow({ meal, index, added, onAdd }: { meal: MealAgain; index: number; added: boolean; onAdd: Props["onAdd"] }) {
  const animates = useAnimatesIn();
  const names = meal.items.map(worded).join(", ");
  const label = added ? `${names} added` : `Add ${names}`;
  return (
    <li className={cx(styles.row, styles.split, animates && "motion-rise", added && styles.done)} style={{ "--i": index } as CSSProperties}>
      <div className={cx(styles.main, own.main)}>
        <span className={styles.text}>
          <span className={cx(styles.name, own.name)}>{names}</span>
          <span className={styles.meta}>{formatNumber(meal.calories)} kcal · {whenHad(meal)}</span>
        </span>
      </div>
      <button type="button" className={cx(styles.quick, added && cx(styles.added, "motion-pop motion-ripple motion-check"))} aria-label={label} title={label} disabled={added} onClick={() => onAdd(meal.items)}>
        {added ? <IconCheck /> : <IconPlus />}
      </button>
    </li>
  );
}
