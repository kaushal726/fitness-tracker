import { describe, expect, it } from "vitest";
import { weekScale } from "./weekBars.ts";

describe("weekScale", () => {
  it("puts the no-change line at the top when every week lost, and at the bottom when every week gained", () => {
    expect(weekScale([-0.4, -0.6], -0.5).zero).toBe(0);
    expect(weekScale([0.4, 0.6], 0.5).zero).toBe(100);
  });

  it("keeps every bar and the plan inside the plot, above and below the line", () => {
    const values = [-0.4, 0.3, -0.9];
    const { zero, length } = weekScale(values, -0.5);
    for (const kg of [...values, -0.5]) {
      const end = kg > 0 ? zero - length(kg) : zero + length(kg);
      expect(end).toBeGreaterThanOrEqual(-1e-9);
      expect(end).toBeLessThanOrEqual(100 + 1e-9);
    }
    expect(length(-0.9)).toBeCloseTo(3 * length(0.3));
  });

  it("does not stretch a tiny week over the whole chart, and copes with nothing", () => {
    expect(weekScale([-0.05], 0).length(-0.05)).toBeCloseTo(10);
    expect(weekScale([], 0).length(0)).toBe(0);
  });
});
