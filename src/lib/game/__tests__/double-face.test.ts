import { describe, expect, it } from "vitest";
import {
  finalMode,
  modeAt,
  secondsUntilNextSwitch,
  switchCount,
} from "../double-face";
import { DEFAULT_SETTINGS } from "../settings";

/** Default switch interval: 7 minutes (REGLES.md §3). */
const SEVEN_MIN = DEFAULT_SETTINGS.twoFaceSwitchMinutes * 60;

describe("Double-face (§3, §5)", () => {
  it("switches sides every 7 minutes by default", () => {
    expect(SEVEN_MIN).toBe(420);
  });

  it("keeps its starting mode during the first 7 minutes", () => {
    expect(modeAt("ally", 0, SEVEN_MIN)).toBe("ally");
    expect(modeAt("ally", 419, SEVEN_MIN)).toBe("ally");
    expect(modeAt("impostor", 419, SEVEN_MIN)).toBe("impostor");
  });

  it("flips at 7:00 exactly, and back at 14:00", () => {
    expect(modeAt("ally", 420, SEVEN_MIN)).toBe("impostor");
    expect(modeAt("impostor", 420, SEVEN_MIN)).toBe("ally");
    expect(modeAt("ally", 840, SEVEN_MIN)).toBe("ally");
  });

  it("treats a negative elapsed time as the start of the game", () => {
    expect(modeAt("impostor", -30, SEVEN_MIN)).toBe("impostor");
    expect(switchCount(-30, SEVEN_MIN)).toBe(0);
  });

  it("final mode = start mode flipped floor(minutes / 7) times (example of §5: ally, 30:12 → ally)", () => {
    expect(switchCount(30 * 60 + 12, SEVEN_MIN)).toBe(4);
    expect(finalMode("ally", 30 * 60 + 12, SEVEN_MIN)).toBe("ally");
    expect(finalMode("ally", 22 * 60, SEVEN_MIN)).toBe("impostor");
    expect(finalMode("impostor", 22 * 60, SEVEN_MIN)).toBe("ally");
  });

  it("follows the host's interval: every 5 min, a 30:12 game has 6 switches", () => {
    const five = 5 * 60;
    expect(switchCount(30 * 60 + 12, five)).toBe(6);
    expect(finalMode("ally", 30 * 60 + 12, five)).toBe("ally");
    expect(modeAt("ally", 299, five)).toBe("ally");
    expect(modeAt("ally", 300, five)).toBe("impostor");
    expect(finalMode("impostor", 26 * 60, five)).toBe("ally");
  });

  it("tells how long until the next switch", () => {
    expect(secondsUntilNextSwitch(0, SEVEN_MIN)).toBe(420);
    expect(secondsUntilNextSwitch(400, SEVEN_MIN)).toBe(20);
    expect(secondsUntilNextSwitch(420, SEVEN_MIN)).toBe(420);
    expect(secondsUntilNextSwitch(-10, SEVEN_MIN)).toBe(430);
    expect(secondsUntilNextSwitch(250, 5 * 60)).toBe(50);
  });
});
