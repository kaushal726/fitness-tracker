import type { Entry } from "../../data/types.ts";
import { KCAL_PER_G } from "../../domain/goals.ts";
import { MEAL_LABELS } from "../../domain/meals.ts";
import { cx } from "../../lib/cx.ts";
import { formatTime } from "../../lib/dates.ts";
import { formatNumber, formatPortionText } from "../../lib/format.ts";
import type { MealType } from "../../nutrition/types.ts";
import { Button, IconButton } from "../../ui/Button";
import { IconPlus } from "../../ui/icons";
import styles from "./MealPanel.module.css";

const MACROS = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fat", label: "Fat" },
] as const;
const PERCENT = 100;

interface Props {
  meal: MealType;
  entries: Entry[];
  /** Entries that are not new: the rest rise into place and glow, once. */
  known: Set<string>;
  onSeen: (id: string) => void;
  onOpen: (entry: Entry) => void;
  onAdd: (meal: MealType) => void;
}

/** One meal of the day: its foods, and the protein, carbs and fat they add up to. There is no target to reach. */
export function MealPanel({ meal, entries, known, onSeen, onOpen, onAdd }: Props) {
  const label = MEAL_LABELS[meal];
  const logged = entries.length > 0;
  const grams = MACROS.map((m) => ({ ...m, grams: entries.reduce((sum, e) => sum + e.nutrition[m.key], 0) }));
  const macroKcal = grams.reduce((sum, m) => sum + m.grams * KCAL_PER_G[m.key], 0);
  // Each nutrient's share of the meal's calories, for the bar that splits them.
  const macros = grams.map((m) => ({ ...m, share: macroKcal > 0 ? (m.grams * KCAL_PER_G[m.key]) / macroKcal : 0 }));

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headText}>
          <h2 className={styles.name}>{label}</h2>
          <p className={styles.detail}>{logged ? `${entries.length} ${entries.length === 1 ? "item" : "items"}` : "Nothing logged yet"}</p>
        </div>
        <IconButton label={`Add to ${label}`} icon={<IconPlus />} variant="primary" onClick={() => onAdd(meal)} />
      </header>

      {logged ? (
        <>
          <ul className={styles.list}>
            {entries.map((e) => (
              <li key={e.id} className={known.has(e.id) ? undefined : "motion-arrive"} onAnimationEnd={() => onSeen(e.id)}>
                <button type="button" className={styles.entry} onClick={() => onOpen(e)}>
                  <span className={styles.entryMain}>
                    <span className={styles.entryName}>{e.name}</span>
                    <span className={styles.entryMeta}>{formatPortionText(e.portionText)} · {formatTime(e.at)}</span>
                  </span>
                  <span className={cx(styles.entryKcal, "num")}>{formatNumber(e.nutrition.calories)}<small> kcal</small></span>
                </button>
              </li>
            ))}
          </ul>
          <footer className={styles.foot}>
            <span className={styles.split} role="img" aria-label={`Calories from ${macros.map((m) => `${m.label.toLowerCase()} ${Math.round(m.share * PERCENT)}%`).join(", ")}`}>
              {macros.map((m) => m.share > 0 && <span key={m.key} className={styles[`m_${m.key}`]} style={{ flexGrow: m.share }} />)}
            </span>
            <span className={styles.macros}>
              {macros.map((m) => (
                <span key={m.key} className={cx(styles.macro, styles[`m_${m.key}`])}>
                  <span className={styles.macroLabel}>{m.label}</span>
                  <span className={cx(styles.macroValue, "num")}>{formatNumber(m.grams)}<small> g</small></span>
                </span>
              ))}
            </span>
          </footer>
        </>
      ) : (
        <Button variant="soft" block icon={<IconPlus />} onClick={() => onAdd(meal)}>Add to {label.toLowerCase()}</Button>
      )}
    </>
  );
}
