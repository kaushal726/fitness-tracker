import { useState } from "react";
import type { WeekChange } from "../../domain/bodyProgress.ts";
import { signedKg } from "../../domain/weighIns.ts";
import { addDays, formatDate } from "../../lib/dates.ts";
import { InsightCard } from "../insights/InsightCard.tsx";
import { Readout } from "../insights/Readout.tsx";
import type { BodyView } from "./useBodyProgress.ts";
import { WeekBars } from "./WeekBars.tsx";
import styles from "./WeeksCard.module.css";

/** For a goal of staying put: a week inside this is level. */
const STEADY_WEEK_KG = 0.25;
const LAST_DAY = 6;

const dayMonth = (iso: string): string => formatDate(iso, { day: "numeric", month: "short" });
const spanOf = (week: WeekChange): string => `${dayMonth(week.start)} to ${dayMonth(addDays(week.start, LAST_DAY))}`;
const loggedDays = ({ days }: WeekChange): string => (days === 0 ? "nothing logged" : `${days} ${days === 1 ? "day" : "days"} logged`);

const wentTo = (kg: number): string => (signedKg(kg) === "0" ? "No change" : kg < 0 ? "Lost" : "Gained");

/** Week by week: how far the estimated weight moved, green when it went the way the goal asks. Tap a week to read it. */
export function WeeksCard({ view }: { view: BodyView }) {
  const { plan, goal, progress } = view;
  const { weeks } = progress;
  const [selected, setSelected] = useState<string | null>(null);

  const logged = weeks.filter((w) => w.days > 0);
  if (logged.length === 0) {
    return (
      <InsightCard label="Week by week" tag="Estimated">
        <Readout value="–" caption="Your weeks show here once a day is over and logged" />
      </InsightCard>
    );
  }

  const isGood = (kg: number): boolean => (goal.direction === 0 ? Math.abs(kg) <= STEADY_WEEK_KG : Math.sign(kg) === goal.direction);
  const totalKg = logged.reduce((sum, w) => sum + w.kg, 0);
  const best = logged.reduce((a, b) => (b.kg * goal.direction > a.kg * goal.direction ? b : a));
  const picked = weeks.find((w) => w.start === selected);

  return (
    <InsightCard label="Week by week" tag="Estimated">
      {picked ? (
        <Readout value={picked.days === 0 ? "–" : signedKg(picked.kg)} unit={picked.days === 0 ? undefined : "kg"} caption={`${spanOf(picked)}, ${loggedDays(picked)}`} />
      ) : (
        <Readout value={signedKg(totalKg)} unit="kg" caption={weeks.length === 1 ? "So far this week" : `${wentTo(totalKg)} over the last ${weeks.length} weeks`} />
      )}
      <WeekBars weeks={weeks} planKg={plan.weeklyChangeKg} isGood={isGood} selected={selected} onSelect={setSelected} describe={(w) => `${spanOf(w)}: ${w.days === 0 ? "" : `${signedKg(w.kg)} kg, `}${loggedDays(w)}`} />
      <dl className={styles.stats}>
        {goal.direction !== 0 && (
          <div>
            <dt>Best week</dt>
            <dd className="num">{isGood(best.kg) ? `${signedKg(best.kg)} kg` : "–"}</dd>
          </div>
        )}
        <div>
          <dt>{goal.direction === 0 ? "Steady weeks" : "Good weeks"}</dt>
          <dd className="num">{logged.filter((w) => isGood(w.kg)).length} of {logged.length}</dd>
        </div>
        <div>
          <dt className={plan.weeklyChangeKg === 0 ? undefined : styles.planKey}>Plan</dt>
          <dd className="num">{plan.weeklyChangeKg === 0 ? "Steady" : `${signedKg(plan.weeklyChangeKg)} kg`}</dd>
        </div>
      </dl>
    </InsightCard>
  );
}
