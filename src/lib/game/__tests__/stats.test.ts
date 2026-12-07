import { describe, expect, it } from "vitest";
import { leadersByTeam, teamLeaders } from "../stats";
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
