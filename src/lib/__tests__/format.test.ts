import { describe, expect, it } from "vitest";
import { formatClock } from "../format";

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
