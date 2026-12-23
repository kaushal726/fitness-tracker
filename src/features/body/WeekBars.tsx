import type { CSSProperties } from "react";
import type { WeekChange } from "../../domain/bodyProgress.ts";
import { signedKg } from "../../domain/weighIns.ts";
import { useAnimatesIn } from "../../lib/arrival.ts";
import { cx } from "../../lib/cx.ts";
import { formatDate } from "../../lib/dates.ts";
import { weekScale } from "./weekBars.ts";
import styles from "./WeekBars.module.css";

/** With fewer weeks than this the bars keep their width, and the places after them wait for the weeks to come. */
const MIN_SLOTS = 6;

interface Props {
  /** Oldest first; the last one is this week. */
  weeks: WeekChange[];
  /** What the plan aims for in a week; 0 draws no line. */
  planKg: number;
  /** Whether a week went the way the goal asks. */
  isGood: (kg: number) => boolean;
  /** The start of the week that is picked. */
  selected: string | null;
  onSelect: (start: string | null) => void;
  /** What a screen reader says for a week. */
  describe: (week: WeekChange) => string;
}

/** Each week as a bar from the no-change line: down for weight lost, up for weight gained, the amount at its end. */
export function WeekBars({ weeks, planKg, isGood, selected, onSelect, describe }: Props) {
  const animates = useAnimatesIn();
  const { zero, length } = weekScale(weeks.map((w) => w.kg), planKg);
  const waiting = Math.max(0, MIN_SLOTS - weeks.length);
  const planAt = planKg > 0 ? zero - length(planKg) : zero + length(planKg);

  return (
    <div className={styles.chart} role="group" aria-label="Estimated weight change in each week" style={{ gridTemplateColumns: `repeat(${weeks.length + waiting}, minmax(0, 1fr))` }}>
      <div className={styles.lines} aria-hidden>
        <span className={styles.zero} style={{ top: `${zero}%` }} />
        {planKg !== 0 && <span className={styles.plan} style={{ top: `${planAt}%` }} />}
      </div>
      {weeks.map((week, i) => {
        const now = i === weeks.length - 1;
        const up = week.kg > 0;
        const size = length(week.kg);
        const picked = selected === week.start;
        return (
          <button key={week.start} type="button" className={cx(styles.week, picked && styles.picked)} aria-pressed={picked} aria-label={describe(week)} onClick={() => onSelect(picked ? null : week.start)}>
            <span className={styles.plot}>
              {week.days === 0 ? (
                <span className={styles.none} style={{ top: `${zero}%` }} />
              ) : (
                <span className={cx(styles.place, up ? styles.up : styles.down)} style={{ top: `${up ? zero - size : zero}%`, height: `${size}%` }}>
                  <span className={cx(styles.bar, isGood(week.kg) ? styles.good : styles.off, now && styles.now, animates && "motion-grow-y")} style={{ "--i": i, transformOrigin: up ? "bottom" : "top" } as CSSProperties} />
                  <span className={cx(styles.value, "num")}>{signedKg(week.kg)}</span>
                </span>
              )}
            </span>
            <span className={styles.date}>
              {now ? <b>Now</b> : <><b className="num">{formatDate(week.start, { day: "numeric" })}</b>{formatDate(week.start, { month: "short" })}</>}
            </span>
          </button>
        );
      })}
      {Array.from({ length: waiting }, (_, i) => (
        <span key={i} className={styles.week} aria-hidden>
          <span className={styles.plot}><span className={styles.none} style={{ top: `${zero}%` }} /></span>
        </span>
      ))}
    </div>
  );
}
