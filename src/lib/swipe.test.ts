import { describe, expect, it } from "vitest";
import { swipeIntent, swipeOffset, swipeTurns, uncoveredSide } from "./swipe.ts";

const WIDTH = 343;
const SLOW_MS = 1000;

describe("swiping sideways", () => {
  it("waits for a clear move, and leaves scrolling the page alone", () => {
    expect(swipeIntent(6, 3)).toBe("undecided");
    expect(swipeIntent(-14, 4)).toBe("sideways");
    expect(swipeIntent(4, 20)).toBe("scroll");
    expect(swipeIntent(12, 12)).toBe("scroll");
  });

  it("uncovers the left when the finger moves right", () => {
    expect(uncoveredSide(40)).toBe("left");
    expect(uncoveredSide(-40)).toBe("right");
  });

  it("turns on a long drag or a quick flick, either way", () => {
    for (const way of [1, -1]) {
      expect(swipeTurns(way * 100, SLOW_MS, WIDTH)).toBe(true);
      expect(swipeTurns(way * 40, 80, WIDTH)).toBe(true);
      expect(swipeTurns(way * 40, SLOW_MS, WIDTH)).toBe(false);
      expect(swipeTurns(way * 12, 10, WIDTH)).toBe(false);
    }
  });

  it("follows the finger, and only gives a little at the end of the row", () => {
    expect(swipeOffset(-80, true)).toBe(-80);
    expect(Math.abs(swipeOffset(-80, false))).toBeLessThan(20);
  });
});
