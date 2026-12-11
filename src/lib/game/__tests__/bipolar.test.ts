import { describe, expect, it } from "vitest";
import { assignRoles } from "../assign";
import {
  BIPOLAR_SCHEDULE_HORIZON_SECONDS,
  bipolarTimingFromSettings,
  moodAt,
  moodSwitchCount,
  scheduleMoodSwings,
  type MoodTiming,
} from "../bipolar";
import { ROLES, rolesOfMode } from "../roles";
import { scoreRound } from "../scoring";
import { parseSecretInfo } from "../secret";
import { DEFAULT_SCORING, DEFAULT_SETTINGS, parseSettings } from "../settings";
import type { RoleAssignment } from "../types";
import { makeTeam, seededRng } from "./helpers";

/** Default timing: a switch every 5 to 7 minutes (REGLES.md §4). */
const DEFAULT: MoodTiming = bipolarTimingFromSettings(DEFAULT_SETTINGS);

describe("Bipolaire: the role (§3)", () => {
  it("is a house role, off by default, in both modes", () => {
    expect(ROLES.bipolar.name).toBe("Bipolaire");
    expect(ROLES.bipolar.origin).toBe("house");
    expect(ROLES.bipolar.enabledByDefault).toBe(false);
    expect(ROLES.bipolar.secretInfo).toBe("bipolarMood");
    expect(rolesOfMode("draft")).toContain("bipolar");
    expect(rolesOfMode("aram")).toContain("bipolar");
  });
});

describe("Bipolaire: switch schedule (§4)", () => {
  it("reads its gaps from the settings: 5 to 7 minutes by default", () => {
    expect(DEFAULT).toEqual({ minGapSeconds: 300, maxGapSeconds: 420 });
    expect(
      bipolarTimingFromSettings(
        parseSettings({ bipolarMinMinutes: 2, bipolarMaxMinutes: 3 }),
      ),
    ).toEqual({ minGapSeconds: 120, maxGapSeconds: 180 });
  });

  it("switches for the first time 5 to 7 minutes after the top départ, not at 0:00", () => {
    for (let seed = 0; seed < 50; seed++) {
      const [first] = scheduleMoodSwings(seededRng(seed), DEFAULT);
      expect(first).toBeGreaterThanOrEqual(300);
      expect(first).toBeLessThanOrEqual(420);
    }
  });

  it("keeps every gap between the minimum and the maximum, at random", () => {
    const gaps = new Set<number>();
    for (let seed = 0; seed < 20; seed++) {
      const schedule = scheduleMoodSwings(seededRng(seed), DEFAULT);
      for (let i = 1; i < schedule.length; i++) {
        const gap = schedule[i]! - schedule[i - 1]!;
        expect(gap).toBeGreaterThanOrEqual(300);
        expect(gap).toBeLessThanOrEqual(420);
        gaps.add(gap);
      }
    }
    // Random, not a fixed interval like the Double-face.
    expect(gaps.size).toBeGreaterThan(10);
  });

  it("plans the first hour of game, in order", () => {
    const schedule = scheduleMoodSwings(seededRng(3), DEFAULT);
    expect(schedule).toEqual([...schedule].sort((a, b) => a - b));
    expect(schedule.at(-1)).toBeLessThanOrEqual(
      BIPOLAR_SCHEDULE_HORIZON_SECONDS,
    );
    // A 7-minute gap at most: the next switch would fall after the horizon.
    expect(schedule.at(-1)! + 420).toBeGreaterThan(
      BIPOLAR_SCHEDULE_HORIZON_SECONDS,
    );
    // 60 min with gaps of 5 to 7 min: between 8 and 12 switches.
    expect(schedule.length).toBeGreaterThanOrEqual(8);
    expect(schedule.length).toBeLessThanOrEqual(12);
  });

  it("uses a fixed gap when the minimum equals the maximum", () => {
    const schedule = scheduleMoodSwings(
      seededRng(1),
      { minGapSeconds: 600, maxGapSeconds: 600 },
      1800,
    );
    expect(schedule).toEqual([600, 1200, 1800]);
  });
});

describe("Bipolaire: current mood (§3)", () => {
  const switches = [300, 720, 1100];

  it("counts the switches already received", () => {
    expect(moodSwitchCount(switches, null)).toBe(0);
    expect(moodSwitchCount(switches, 0)).toBe(0);
    expect(moodSwitchCount(switches, 299)).toBe(0);
    expect(moodSwitchCount(switches, 300)).toBe(1);
    expect(moodSwitchCount(switches, 900)).toBe(2);
    expect(moodSwitchCount(switches, 5000)).toBe(3);
  });

  it("alternates between toxic and good vibes at each switch", () => {
    expect(moodAt("toxic", switches, null)).toBe("toxic");
    expect(moodAt("toxic", switches, 100)).toBe("toxic");
    expect(moodAt("toxic", switches, 300)).toBe("goodVibes");
    expect(moodAt("toxic", switches, 800)).toBe("toxic");
    expect(moodAt("goodVibes", switches, 800)).toBe("goodVibes");
    expect(moodAt("goodVibes", switches, 1200)).toBe("toxic");
  });
});

describe("Bipolaire: dealt with a secret (§3)", () => {
  const team = makeTeam("A", ["a", "b", "c"]);
  const settings = parseSettings({
    activeRoles: {
      draft: ["impostor", "superhero", "bipolar"],
      aram: ["impostor", "superhero", "bipolar"],
    },
  });

  it("gets a random starting mood and the planned switches", () => {
    const starts = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const bipolar = assignRoles(team, settings, seededRng(seed)).find(
        (a) => a.role === "bipolar",
      );
      if (bipolar?.secret?.kind !== "bipolar")
        throw new Error("missing bipolar secret");
      starts.add(bipolar.secret.startMood);
      const [first] = bipolar.secret.switchAtSeconds;
      expect(first).toBeGreaterThanOrEqual(300);
      expect(first).toBeLessThanOrEqual(420);
    }
    expect(starts).toEqual(new Set(["toxic", "goodVibes"]));
  });

  it("uses the gaps set by the host", () => {
    const fast = parseSettings({
      ...settings,
      bipolarMinMinutes: 1,
      bipolarMaxMinutes: 1,
    });
    const bipolar = assignRoles(team, fast, seededRng(1)).find(
      (a) => a.role === "bipolar",
    );
    if (bipolar?.secret?.kind !== "bipolar")
      throw new Error("missing bipolar secret");
    expect(bipolar.secret.switchAtSeconds.slice(0, 3)).toEqual([60, 120, 180]);
  });

  it("stores a secret that is read back as is, and refuses a malformed one", () => {
    const secret = {
      kind: "bipolar",
      startMood: "toxic",
      switchAtSeconds: [300, 700],
    };
    expect(parseSecretInfo(secret)).toEqual(secret);
    expect(parseSecretInfo({ ...secret, startMood: "angry" })).toBeNull();
    expect(parseSecretInfo({ kind: "bipolar", startMood: "toxic" })).toBeNull();
  });
});

describe("Bipolaire: settings (§4)", () => {
  it("switches every 5 to 7 minutes by default", () => {
    expect(DEFAULT_SETTINGS.bipolarMinMinutes).toBe(5);
    expect(DEFAULT_SETTINGS.bipolarMaxMinutes).toBe(7);
    expect(parseSettings({}).bipolarMinMinutes).toBe(5);
  });

  it("refuses a minimum above the maximum", () => {
    expect(() =>
      parseSettings({ bipolarMinMinutes: 8, bipolarMaxMinutes: 6 }),
    ).toThrow(/bipolarMinAboveMax/);
  });
});

describe("Bipolaire: points (§7)", () => {
  const roles: RoleAssignment[] = [
    {
      playerId: "me",
      team: "A",
      role: "bipolar",
      secret: { kind: "bipolar", startMood: "toxic", switchAtSeconds: [300] },
    },
    { playerId: "t1", team: "A", role: "impostor", secret: null },
    { playerId: "t2", team: "A", role: "superhero", secret: null },
  ];
  const scoreOf = (outcome: "win" | "loss") =>
    scoreRound(
      roles,
      [],
      [{ team: "A", outcome, durationSeconds: 1500 }],
      [],
      DEFAULT_SETTINGS,
    ).find((s) => s.playerId === "me")!;

  it("+2 on a win, −2 on a loss, no bonus", () => {
    expect(DEFAULT_SCORING.bipolar).toEqual({ win: 2, loss: -2 });
    expect(scoreOf("win").breakdown.map((l) => [l.key, l.points])).toEqual([
      ["undiscovered", 2],
      ["win", 2],
    ]);
    expect(scoreOf("loss").breakdown.map((l) => [l.key, l.points])).toEqual([
      ["undiscovered", 2],
      ["loss", -2],
    ]);
  });
});
