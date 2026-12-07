import { describe, expect, it } from "vitest";
import { isPhaseOver, secondsLeft } from "../timers";

const end = Date.UTC(2026, 0, 1, 21, 0, 0);

describe("secondsLeft (shared timers from phase_ends_at, §4)", () => {
  it("counts the whole seconds left, rounded up", () => {
    expect(secondsLeft(end, end - 90_000)).toBe(90);
    expect(secondsLeft(end, end - 89_001)).toBe(90);
  });

  it("is 0 once the end is reached, never negative", () => {
    expect(secondsLeft(end, end)).toBe(0);
    expect(secondsLeft(end, end + 5000)).toBe(0);
  });

  it("is null for a phase without timer", () => {
    expect(secondsLeft(null, end)).toBeNull();
  });
});

describe("isPhaseOver", () => {
  it("is true once the end time is reached", () => {
    expect(isPhaseOver(end, end - 1)).toBe(false);
    expect(isPhaseOver(end, end)).toBe(true);
  });

  it("accepts a tolerance for clients whose clock is slightly ahead", () => {
    expect(isPhaseOver(end, end - 1500, 2000)).toBe(true);
    expect(isPhaseOver(end, end - 2500, 2000)).toBe(false);
  });

  it("is never over for a phase without timer", () => {
    expect(isPhaseOver(null, end)).toBe(false);
  });
});
