import type { Side } from "./side.ts";

/** How far a finger moves before it is clear whether it is swiping sideways or scrolling the page. */
const DECIDE_PX = 10;
/** A swipe goes this much further sideways than up or down. */
const SIDEWAYS_RATIO = 1.2;
/** Past this share of the width, or this many pixels on a wide card, letting go turns the page. */
const TURN_SHARE = 0.22;
const TURN_MAX_PX = 90;
/** A quick flick turns it sooner. */
const FLICK_PX = 28;
const FLICK_PX_PER_MS = 0.35;
/** How much of the finger's movement is followed when there is nothing on that side. */
const END_GIVE = 0.22;

export type SwipeIntent = "undecided" | "sideways" | "scroll";

export function swipeIntent(dx: number, dy: number): SwipeIntent {
  if (Math.hypot(dx, dy) < DECIDE_PX) return "undecided";
  return Math.abs(dx) > Math.abs(dy) * SIDEWAYS_RATIO ? "sideways" : "scroll";
}

/** The side being uncovered: a finger moving right brings in what is on the left. */
export const uncoveredSide = (dx: number): Side => (dx > 0 ? "left" : "right");

/** Whether a finger lifted here has gone far enough, or fast enough, to turn the page. */
export function swipeTurns(dx: number, ms: number, width: number): boolean {
  const distance = Math.abs(dx);
  if (distance >= Math.min(width * TURN_SHARE, TURN_MAX_PX)) return true;
  return distance >= FLICK_PX && distance / Math.max(ms, 1) >= FLICK_PX_PER_MS;
}

/** Where the page sits under the finger: right with it, or barely moving when there is nothing to turn to. */
export const swipeOffset = (dx: number, canTurn: boolean): number => (canTurn ? dx : dx * END_GIVE);
