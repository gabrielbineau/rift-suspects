import { describe, expect, it } from "vitest";
import {
  fillMissingStats,
  leadersByTeam,
  statsInputSchema,
  teamLeaders,
  teamTrailers,
  trailersByTeam,
} from "../stats";
import type { PlayerStats } from "../types";

const s = (
  playerId: string,
  kills: number,
  deaths: number,
  assists: number,
  damage: number,
): PlayerStats => ({ playerId, kills, deaths, assists, damage });

describe("teamLeaders (§5)", () => {
  it("finds the first of the team in kills, assists, deaths and damage", () => {
    const leaders = teamLeaders([
      s("anna", 10, 2, 3, 20000),
      s("bilal", 2, 9, 15, 12000),
      s("chloe", 5, 4, 7, 31000),
    ]);
    expect(leaders.kills).toEqual(["anna"]);
    expect(leaders.deaths).toEqual(["bilal"]);
    expect(leaders.assists).toEqual(["bilal"]);
    expect(leaders.damage).toEqual(["chloe"]);
  });

  it("counts every tied player as first", () => {
    const leaders = teamLeaders([
      s("anna", 7, 3, 5, 15000),
      s("bilal", 7, 3, 5, 15000),
      s("chloe", 1, 1, 1, 1000),
    ]);
    expect(leaders.kills).toEqual(["anna", "bilal"]);
    expect(leaders.deaths).toEqual(["anna", "bilal"]);
    expect(leaders.assists).toEqual(["anna", "bilal"]);
    expect(leaders.damage).toEqual(["anna", "bilal"]);
  });

  it("applies the tie rule literally when everyone is at 0", () => {
    const leaders = teamLeaders([
      s("anna", 0, 0, 0, 0),
      s("bilal", 0, 0, 0, 0),
    ]);
    expect(leaders.kills).toEqual(["anna", "bilal"]);
  });

  it("has no leader when no stats were entered", () => {
    expect(teamLeaders([])).toEqual({
      kills: [],
      deaths: [],
      assists: [],
      damage: [],
    });
  });
});

describe("leadersByTeam (§5)", () => {
  it("ranks each team of the room separately", () => {
    const leaders = leadersByTeam(
      [
        { playerId: "a1", team: "A" },
        { playerId: "a2", team: "A" },
        { playerId: "b1", team: "B" },
        { playerId: "b2", team: "B" },
      ],
      [
        s("a1", 3, 0, 0, 100),
        s("a2", 1, 0, 0, 200),
        s("b1", 20, 0, 0, 50),
        s("b2", 2, 0, 0, 900),
      ],
    );
    // b1 has the most kills of the room, but a1 is still first of team A.
    expect(leaders.A.kills).toEqual(["a1"]);
    expect(leaders.B.kills).toEqual(["b1"]);
    expect(leaders.A.damage).toEqual(["a2"]);
    expect(leaders.B.damage).toEqual(["b2"]);
  });

  it("ignores stats of anyone who is not a player of the room", () => {
    const leaders = leadersByTeam(
      [{ playerId: "a1", team: "A" }],
      [s("a1", 1, 1, 1, 1), s("stranger", 30, 30, 30, 99999)],
    );
    expect(leaders.A.kills).toEqual(["a1"]);
    expect(leaders.B.kills).toEqual([]);
  });
});

describe("teamTrailers (§5: the Voleur's fewest damage)", () => {
  it("finds the last of the team for each stat", () => {
    const trailers = teamTrailers([
      s("anna", 10, 2, 3, 20000),
      s("bilal", 2, 9, 15, 12000),
      s("chloe", 5, 4, 7, 31000),
    ]);
    expect(trailers.damage).toEqual(["bilal"]);
    expect(trailers.kills).toEqual(["bilal"]);
    expect(trailers.deaths).toEqual(["anna"]);
  });

  it("counts every tied player as last, even at 0", () => {
    const trailers = teamTrailers([
      s("anna", 3, 0, 0, 0),
      s("bilal", 1, 0, 0, 0),
      s("chloe", 2, 0, 0, 5000),
    ]);
    expect(trailers.damage).toEqual(["anna", "bilal"]);
  });

  it("has nobody last when no stats were entered", () => {
    expect(teamTrailers([]).damage).toEqual([]);
  });
});

describe("trailersByTeam (§5)", () => {
  it("ranks each team of the room separately, room players only", () => {
    const trailers = trailersByTeam(
      [
        { playerId: "a1", team: "A" },
        { playerId: "a2", team: "A" },
        { playerId: "b1", team: "B" },
        { playerId: "b2", team: "B" },
      ],
      [
        s("a1", 0, 0, 0, 100),
        s("a2", 0, 0, 0, 200),
        s("b1", 0, 0, 0, 900),
        s("b2", 0, 0, 0, 300),
        s("stranger", 0, 0, 0, 1),
      ],
    );
    // b2 dealt more than a1, but is still last of team B.
    expect(trailers.A.damage).toEqual(["a1"]);
    expect(trailers.B.damage).toEqual(["b2"]);
  });
});

describe("fillMissingStats (§5: stats not entered count as 0)", () => {
  it("gives 0 everywhere to players who entered nothing, in the players' order", () => {
    expect(
      fillMissingStats(["anna", "bilal"], [s("bilal", 3, 2, 1, 9000)]),
    ).toEqual([s("anna", 0, 0, 0, 0), s("bilal", 3, 2, 1, 9000)]);
  });

  it("ignores stats of anyone who is not a player of the round", () => {
    expect(fillMissingStats(["anna"], [s("ghost", 9, 9, 9, 9)])).toEqual([
      s("anna", 0, 0, 0, 0),
    ]);
  });
});

describe("statsInputSchema (§5)", () => {
  it("accepts whole numbers ≥ 0", () => {
    expect(
      statsInputSchema.parse({ kills: 4, deaths: 0, assists: 12, damage: 23456 }),
    ).toEqual({ kills: 4, deaths: 0, assists: 12, damage: 23456 });
  });

  it("refuses negative, fractional, missing or absurd values", () => {
    const ok = { kills: 1, deaths: 1, assists: 1, damage: 1 };
    for (const bad of [
      { ...ok, kills: -1 },
      { ...ok, deaths: 1.5 },
      { ...ok, assists: 1000 },
      { ...ok, damage: 10_000_000 },
      { kills: 1, deaths: 1, assists: 1 },
    ])
      expect(statsInputSchema.safeParse(bad).success).toBe(false);
  });
});
