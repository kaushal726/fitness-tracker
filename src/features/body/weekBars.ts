/* Where the bars of the week chart stand: a line for "no change", weeks that gained above it and weeks that lost below it,
 * all on one scale so a longer bar is always a bigger week. */

/** A scale never shows less than this in all, so a tiny week does not fill the chart. */
const MIN_SPAN_KG = 0.5;

export interface WeekScale {
  /** How far down the plot the no-change line is, in percent. */
  zero: number;
  /** The length of a bar for this many kilos, in percent of the plot. */
  length: (kg: number) => number;
}

/** A scale that holds every value, and the plan's when there is one. */
export function weekScale(values: number[], planKg: number): WeekScale {
  const all = [0, planKg, ...values];
  const up = Math.max(...all);
  const down = -Math.min(...all);
  const span = Math.max(up + down, MIN_SPAN_KG);
  // Room that is left over goes to the side the bars are on.
  const spare = span - (up + down);
  const above = up > down ? up + spare : up;
  return { zero: (above / span) * 100, length: (kg) => (Math.abs(kg) / span) * 100 };
}
