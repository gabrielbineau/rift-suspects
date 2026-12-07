import { describe, expect, it } from "vitest";
import {
  gameDurationSeconds,
  MAX_GAME_SECONDS,
  missingTeamResults,
  oppositeOutcome,
  resultsToSave,
  teamResultInputSchema,
} from "../results";

describe("oppositeOutcome", () => {
  it("swaps a win and a loss", () => {
    expect(oppositeOutcome("win")).toBe("loss");
    expect(oppositeOutcome("loss")).toBe("win");
  });
});

describe("resultsToSave (§5, option « même partie »)", () => {
  const a = { team: "A", outcome: "win", durationSeconds: 1812 } as const;

  it("saves only the given team in the 1-team format", () => {
    expect(resultsToSave(a, "single", true)).toEqual([a]);
  });

  it("fills the other team with the opposite outcome and the same duration", () => {
    expect(resultsToSave(a, "duo", true)).toEqual([
      a,
      { team: "B", outcome: "loss", durationSeconds: 1812 },
    ]);
    expect(
      resultsToSave(
        { team: "B", outcome: "win", durationSeconds: 900 },
        "duo",
        true,
      ),
    ).toEqual([
      { team: "B", outcome: "win", durationSeconds: 900 },
      { team: "A", outcome: "loss", durationSeconds: 900 },
    ]);
  });

  it("leaves the other team alone when the teams played separate games", () => {
    expect(resultsToSave(a, "duo", false)).toEqual([a]);
  });
});

describe("missingTeamResults (§5)", () => {
  it("lists the teams in play without an outcome or a duration", () => {
    expect(missingTeamResults("single", [])).toEqual(["A"]);
    expect(
      missingTeamResults("duo", [
        { team: "A", outcome: "win", durationSeconds: 1200 },
        { team: "B", outcome: "loss", durationSeconds: null },
      ]),
    ).toEqual(["B"]);
    expect(
      missingTeamResults("duo", [
        { team: "A", outcome: null, durationSeconds: 1200 },
      ]),
    ).toEqual(["A", "B"]);
  });

  it("is empty when every team in play is complete, a 0 duration included", () => {
    expect(
      missingTeamResults("single", [
        { team: "A", outcome: "loss", durationSeconds: 0 },
        // Team B is not in play in the 1-team format.
        { team: "B", outcome: null, durationSeconds: null },
      ]),
    ).toEqual([]);
  });
});

describe("gameDurationSeconds (§5: prefilled from the site's clock)", () => {
  const start = Date.UTC(2026, 0, 1, 20, 0, 0);

  it("is the whole seconds between « Top départ » and the end of the game", () => {
    expect(gameDurationSeconds(start, start + (30 * 60 + 12) * 1000 + 999)).toBe(
      30 * 60 + 12,
    );
  });

  it("is null when the clock was never started", () => {
    expect(gameDurationSeconds(null, start)).toBeNull();
  });

  it("stays between 0 and the maximum duration", () => {
    expect(gameDurationSeconds(start, start - 5000)).toBe(0);
    expect(gameDurationSeconds(start, start + 10 * 3600 * 1000)).toBe(
      MAX_GAME_SECONDS,
    );
  });
});

describe("teamResultInputSchema", () => {
  it("accepts a team, an outcome and a duration in whole seconds", () => {
    expect(
      teamResultInputSchema.parse({
        team: "A",
        outcome: "win",
        durationSeconds: 1812,
      }),
    ).toEqual({ team: "A", outcome: "win", durationSeconds: 1812 });
  });

  it("refuses negative, fractional or absurd durations and unknown values", () => {
    const bad = [
      { team: "A", outcome: "win", durationSeconds: -1 },
      { team: "A", outcome: "win", durationSeconds: 12.5 },
      { team: "A", outcome: "win", durationSeconds: MAX_GAME_SECONDS + 1 },
      { team: "C", outcome: "win", durationSeconds: 10 },
      { team: "A", outcome: "draw", durationSeconds: 10 },
    ];
    for (const input of bad)
      expect(teamResultInputSchema.safeParse(input).success).toBe(false);
  });
});
