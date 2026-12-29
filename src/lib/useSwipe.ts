import { useRef, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import type { Side } from "./side.ts";
import { swipeIntent, swipeOffset, swipeTurns, uncoveredSide } from "./swipe.ts";

/** Where the next page starts from as it slides in. */
const ENTER_PX = 72;
/** How far the finger goes for the page under it to fade to its faintest. */
const FADE_OVER_PX = 260;
const FAINTEST = 0.25;
/** A click this soon after a swipe is the finger lifting, not a tap. */
const LIFT_CLICK_MS = 300;

interface Options {
  /** Whether there is anything on that side to turn to. */
  canTurn: (side: Side) => boolean;
  /** Turns to what is on that side. */
  onTurn: (side: Side) => void;
}

interface Gesture {
  pointerId: number;
  x: number;
  y: number;
  at: number;
  swiping: boolean;
}

/** Moves the `swipe-page` parts of an area (motion.css); at zero they are back in their place. */
function place(area: HTMLElement, x: number, opacity: number) {
  area.style.setProperty("--swipe-x", `${x}px`);
  area.style.setProperty("--swipe-opacity", String(opacity));
}

function settle(area: HTMLElement) {
  delete area.dataset.swiping;
  area.style.removeProperty("--swipe-x");
  area.style.removeProperty("--swipe-opacity");
}

/**
 * Turns pages with a finger. Spread the result on an element with the class `swipe-area`; what is inside it with the
 * class `swipe-page` follows the finger, and the next page slides in when `onTurn` has drawn it. Scrolling the page
 * up and down still works from the same spot, and a swipe that starts on a button does not press it.
 */
export function useSwipe({ canTurn, onTurn }: Options) {
  const gesture = useRef<Gesture | null>(null);
  const swipeEndedAt = useRef(-LIFT_CLICK_MS);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!e.isPrimary) return;
    // A mouse selects text by dragging, and has the days and tabs to click.
    gesture.current = e.pointerType === "mouse" ? null : { pointerId: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, swiping: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.swiping) {
      const intent = swipeIntent(dx, e.clientY - g.y);
      if (intent === "undecided") return;
      if (intent === "scroll") {
        gesture.current = null;
        return;
      }
      g.swiping = true;
      e.currentTarget.dataset.swiping = "";
    }
    const x = swipeOffset(dx, canTurn(uncoveredSide(dx)));
    place(e.currentTarget, x, Math.max(FAINTEST, 1 - Math.abs(x) / FADE_OVER_PX));
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    if (!g.swiping) return;
    swipeEndedAt.current = e.timeStamp;
    const area = e.currentTarget;
    const dx = e.clientX - g.x;
    const side = uncoveredSide(dx);
    if (canTurn(side) && swipeTurns(dx, e.timeStamp - g.at, area.clientWidth)) {
      flushSync(() => onTurn(side));
      place(area, side === "left" ? -ENTER_PX : ENTER_PX, 0);
      area.getBoundingClientRect(); // draws the new page at its start, so that it slides from there
    }
    settle(area);
  };

  const onPointerCancel = (e: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId !== e.pointerId) return;
    gesture.current = null;
    settle(e.currentTarget);
  };

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (e.timeStamp - swipeEndedAt.current >= LIFT_CLICK_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}
