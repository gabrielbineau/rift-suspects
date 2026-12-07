import { describe, expect, it } from "vitest";
import {
  TWO_FACE_SWITCH_SECONDS,
  finalMode,
  modeAt,
  secondsUntilNextSwitch,
  switchCount,
} from "../double-face";

describe("Double-face (§3, §5)", () => {
  it("switches sides every 7 minutes", () => {
    expect(TWO_FACE_SWITCH_SECONDS).toBe(420);
  });

  it("keeps its starting mode during the first 7 minutes", () => {
    expect(modeAt("ally", 0)).toBe("ally");
    expect(modeAt("ally", 419)).toBe("ally");
    expect(modeAt("impostor", 419)).toBe("impostor");
  });

  it("flips at 7:00 exactly, and back at 14:00", () => {
    expect(modeAt("ally", 420)).toBe("impostor");
    expect(modeAt("impostor", 420)).toBe("ally");
    expect(modeAt("ally", 840)).toBe("ally");
  });

  it("treats a negative elapsed time as the start of the game", () => {
    expect(modeAt("impostor", -30)).toBe("impostor");
    expect(switchCount(-30)).toBe(0);
  });

  it("final mode = start mode flipped floor(minutes / 7) times (example of §5: ally, 30:12 → ally)", () => {
    expect(switchCount(30 * 60 + 12)).toBe(4);
    expect(finalMode("ally", 30 * 60 + 12)).toBe("ally");
    expect(finalMode("ally", 22 * 60)).toBe("impostor");
    expect(finalMode("impostor", 22 * 60)).toBe("ally");
  });

  it("tells how long until the next switch", () => {
    expect(secondsUntilNextSwitch(0)).toBe(420);
    expect(secondsUntilNextSwitch(400)).toBe(20);
    expect(secondsUntilNextSwitch(420)).toBe(420);
    expect(secondsUntilNextSwitch(-10)).toBe(430);
  });
});
