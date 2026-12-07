import { describe, expect, it } from "vitest";
import { formatClock, formatPoints, splitDuration } from "../format";

describe("formatClock", () => {
  it("shows minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(30 * 60 + 12)).toBe("30:12");
  });

  it("goes past an hour in minutes, like LoL", () => {
    expect(formatClock(75 * 60)).toBe("75:00");
  });

  it("floors fractions and clamps negative values to 0:00", () => {
    expect(formatClock(59.9)).toBe("0:59");
    expect(formatClock(-3)).toBe("0:00");
  });
});

describe("formatPoints", () => {
  it("always shows the sign, with a true minus sign", () => {
    expect(formatPoints(4)).toBe("+4");
    expect(formatPoints(-3)).toBe("−3");
    expect(formatPoints(0)).toBe("0");
  });
});

describe("splitDuration", () => {
  it("splits seconds into minutes and seconds", () => {
    expect(splitDuration(30 * 60 + 12)).toEqual({ minutes: 30, seconds: 12 });
    expect(splitDuration(-4)).toEqual({ minutes: 0, seconds: 0 });
  });
});
