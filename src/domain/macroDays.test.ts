import { describe, expect, it } from "vitest";
import { entry } from "../test/entries.ts";
import { MACRO_DAYS_SHOWN, macroDays } from "./macroDays.ts";

const TODAY = "2026-10-05";
const GOAL = 2000;

describe("macroDays", () => {
  it("gives every one of the latest days, oldest first and today last, across a month's end", () => {
    const days = macroDays([], GOAL, TODAY);
    expect(days).toHaveLength(MACRO_DAYS_SHOWN);
    expect(days[0].date).toBe("2026-09-22");
    expect(days[days.length - 1].date).toBe(TODAY);
    expect(days.every((d) => d.status === "empty" && d.protein === 0)).toBe(true);
  });

  it("adds up a day's entries for each nutrient and leaves out days outside the window", () => {
    const days = macroDays(
      [
        entry("2026-10-04", 900, { protein: 30, carbs: 100, fat: 20 }),
        entry("2026-10-04", 900, { protein: 40, carbs: 80, fat: 25 }),
        entry("2026-09-21", 1800, { protein: 500 }),
        entry("2026-10-06", 1800, { protein: 500 }),
      ],
      GOAL,
      TODAY,
    );
    expect(days[days.length - 2]).toEqual({ date: "2026-10-04", protein: 70, carbs: 180, fat: 45, status: "full" });
    expect(days.filter((d) => d.status !== "empty")).toHaveLength(1);
  });

  it("tells a half-logged day from a full one, and never calls today half-logged", () => {
    const status = (date: string, kcal: number) => macroDays([entry(date, kcal)], GOAL, TODAY).find((d) => d.date === date)?.status;
    expect(status("2026-10-03", GOAL * 0.4 - 1)).toBe("partial");
    expect(status("2026-10-03", GOAL * 0.4)).toBe("full");
    expect(status(TODAY, 100)).toBe("today");
  });
});
