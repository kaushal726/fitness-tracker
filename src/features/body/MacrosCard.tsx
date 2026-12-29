import { useState, type CSSProperties } from "react";
import type { MacroDay, MacroKey } from "../../domain/macroDays.ts";
import { formatKg } from "../../domain/progressNote.ts";
import { formatDate } from "../../lib/dates.ts";
import { formatNumber } from "../../lib/format.ts";
import { ProgressBar } from "../../ui/ProgressBar";
import { Segmented, type SegmentOption } from "../../ui/Segmented";
import { ColumnChart, type Column, type ColumnTone } from "../insights/ColumnChart.tsx";
import { InsightCard } from "../insights/InsightCard.tsx";
import { Readout } from "../insights/Readout.tsx";
import type { BodyView } from "./useBodyProgress.ts";
import styles from "./MacrosCard.module.css";

const OPTIONS: SegmentOption<MacroKey>[] = [
  { value: "protein", label: "Protein" },
  { value: "carbs", label: "Carbs" },
  { value: "fat", label: "Fat" },
];
const NAMES: Record<MacroKey, string> = { protein: "Protein", carbs: "Carbs", fat: "Fat" };
const TONES: Record<MacroDay["status"], ColumnTone> = { empty: "muted", partial: "muted", full: "series", today: "seriesSoft" };
const CHART_HEIGHT = 112;
const HEADROOM = 1.3;
/** Every second day is dated, counted back from today, so the numbers do not run into each other on a phone. */
const TICK_EVERY = 2;

function describe(day: MacroDay, macro: MacroKey, goal: number): string {
  const date = formatDate(day.date, { weekday: "short", day: "numeric", month: "short" });
  if (day.status === "empty") return `${date}: nothing logged`;
  if (day.status === "today") return `${date}, today so far`;
  if (day.status === "partial") return `${date}: looks half-logged`;
  const diff = Math.round(day[macro]) - Math.round(goal);
  return `${date}: ${diff === 0 ? "exactly your goal" : `${formatNumber(Math.abs(diff))} g ${diff > 0 ? "over" : "under"} your goal`}`;
}

/** How the average day stands against the goal, in a sentence. Protein is judged per kilogram, the way it is usually advised. */
function adviceFor(macro: MacroKey, average: number, goal: number, proteinAim: number): string {
  if (macro === "protein") {
    return average >= proteinAim
      ? "You are getting what your goal asks for."
      : `About ${formatNumber(proteinAim)} g a day protects muscle while your weight changes: ${formatNumber(proteinAim - average)} g more than now.`;
  }
  const diff = Math.round(average) - Math.round(goal);
  if (diff === 0) return "Right on your goal.";
  return `${formatNumber(Math.abs(diff))} g a day ${diff > 0 ? "over" : "under"} your goal of ${formatNumber(goal)} g.`;
}

/** Protein, carbs and fat, one at a time: the average day against the goal, and each of the latest days. */
export function MacrosCard({ view }: { view: BodyView }) {
  const { goal, plan, progress: p, macroDays: days } = view;
  const [macro, setMacro] = useState<MacroKey>("protein");
  const [column, setColumn] = useState<Column | null>(null);

  const target = plan.targets[macro];
  const perKgAim = goal.proteinPerKg;
  const average = p.avgMacros?.[macro] ?? null;
  const isProtein = macro === "protein";
  const hasDays = days.some((d) => d.status !== "empty");

  const columns: Column[] = days.map((d, i) => {
    const caption = describe(d, macro, target);
    return {
      key: d.date,
      label: caption,
      tick: (days.length - 1 - i) % TICK_EVERY === 0 ? String(Number(d.date.slice(-2))) : "",
      value: d.status === "empty" ? null : d[macro],
      tone: TONES[d.status],
      current: d.status === "today",
      detail: d.status === "empty" ? "Nothing logged" : `${formatNumber(d[macro])} g`,
    };
  });
  const max = Math.max(target * HEADROOM, ...days.map((d) => d[macro]), 1);

  /** Above the chart: the day that is pointed at, or what the chart covers. */
  const chartTitle = !column ? `Last ${days.length} days` : column.value === null ? column.label : `${column.detail} · ${column.label}`;
  const averageReadout =
    average === null ? (
      <Readout value="–" unit="g a day" caption="Your average shows once a few days are logged" />
    ) : isProtein ? (
      <Readout value={(average / p.currentKg).toFixed(1)} unit="g per kg" caption={`${formatNumber(average)} g a day at ${formatKg(p.currentKg)}`} />
    ) : (
      <Readout value={formatNumber(average)} unit="g a day" caption={`Average of your last ${p.paceDays} logged days`} />
    );

  return (
    <InsightCard label="Protein, carbs and fat" tag={isProtein ? `Aim ${perKgAim} g per kg` : `Goal ${formatNumber(target)} g`}>
      <Segmented label="Nutrient to show" value={macro} onChange={(next) => { setMacro(next); setColumn(null); }} options={OPTIONS} />
      {average === null && !hasDays ? (
        <p className={styles.empty}>Shows once a few days are logged.</p>
      ) : (
        <>
          {averageReadout}
          {average !== null && (
            <>
              <ProgressBar value={isProtein ? average / p.currentKg : average} max={isProtein ? perKgAim : target} tone={macro} label={`${NAMES[macro]} on an average day against your goal`} />
              <p className={styles.line}>{adviceFor(macro, average, target, perKgAim * p.currentKg)}</p>
            </>
          )}
          <p className={styles.chartTitle} aria-live="polite">{chartTitle}</p>
          <div style={{ "--series": `var(--viz-${macro})` } as CSSProperties}>
            <ColumnChart key={macro} columns={columns} reference={{ value: target, label: "Goal" }} max={max} height={CHART_HEIGHT} title={`${NAMES[macro]} on each of the last ${days.length} days, against your goal`} onActive={setColumn} />
          </div>
        </>
      )}
    </InsightCard>
  );
}
