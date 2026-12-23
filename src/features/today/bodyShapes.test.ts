import { describe, expect, it } from "vitest";
import { bodyAt } from "./bodyShapes.ts";

const commands = (path: string) => path.replace(/[^A-Z]/g, "");
const TENTHS = Array.from({ length: 16 }, (_, i) => i / 10);

describe("the body on the calorie card", () => {
  it("draws every build with the same curves, so one can ease into another", () => {
    const shape = commands(bodyAt(0));
    for (const share of TENTHS) expect(commands(bodyAt(share))).toBe(shape);
  });

  it("closes each outline back at the crown", () => {
    for (const share of TENTHS) {
      expect(bodyAt(share).startsWith("M50 3C")).toBe(true);
      expect(bodyAt(share).endsWith("50 3Z")).toBe(true);
    }
  });

  it("fills out at every tenth of the goal, and holds still in between", () => {
    for (let i = 1; i <= 10; i += 1) expect(bodyAt(i / 10)).not.toBe(bodyAt((i - 1) / 10));
    expect(bodyAt(0.49)).toBe(bodyAt(0.41));
    expect(bodyAt(0.7)).not.toBe(bodyAt(0.69));
  });

  it("stays fit a little past the goal, then grows heavier until it can grow no more", () => {
    expect(bodyAt(1.05)).toBe(bodyAt(1));
    expect(bodyAt(1.06)).not.toBe(bodyAt(1));
    expect(bodyAt(1.26)).not.toBe(bodyAt(1.16));
    expect(bodyAt(1.5)).toBe(bodyAt(3));
  });
});
