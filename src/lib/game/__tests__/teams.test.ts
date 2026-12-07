import { describe, expect, it } from "vitest";
import { InvalidTeamsError } from "../errors";
import {
  assertValidTeams,
  balanceTeams,
  groupByTeam,
  teamsInPlay,
  validateNickname,
  validateTeams,
} from "../teams";
import { makeTeam } from "./helpers";

const ids = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

describe("teams (§2)", () => {
  it("uses team A only in single format, A and B in duo format", () => {
    expect(teamsInPlay("single")).toEqual(["A"]);
    expect(teamsInPlay("duo")).toEqual(["A", "B"]);
  });

  it.each([3, 4, 5])("accepts a single team of %i players", (n) => {
    expect(validateTeams(makeTeam("A", ids("a", n)), "single")).toEqual([]);
  });

  it("rejects a single team of fewer than 3 or more than 5 players", () => {
    expect(validateTeams(makeTeam("A", ids("a", 2)), "single")).toEqual([
      { kind: "tooFew", team: "A", count: 2 },
    ]);
    expect(validateTeams(makeTeam("A", ids("a", 6)), "single")).toEqual([
      { kind: "tooMany", team: "A", count: 6 },
    ]);
  });

  it("rejects team B players in single format", () => {
    const players = [...makeTeam("A", ids("a", 3)), ...makeTeam("B", ["b1"])];
    expect(validateTeams(players, "single")).toEqual([
      { kind: "teamNotAllowed", team: "B" },
    ]);
  });

  it("requires 3 to 5 players in each team in duo format, sizes may differ (5 vs 3)", () => {
    const fiveVsThree = [
      ...makeTeam("A", ids("a", 5)),
      ...makeTeam("B", ids("b", 3)),
    ];
    expect(validateTeams(fiveVsThree, "duo")).toEqual([]);

    const fourVsTwo = [
      ...makeTeam("A", ids("a", 4)),
      ...makeTeam("B", ids("b", 2)),
    ];
    expect(validateTeams(fourVsTwo, "duo")).toEqual([
      { kind: "tooFew", team: "B", count: 2 },
    ]);
  });

  it("throws a typed error listing the issues", () => {
    const error = (() => {
      try {
        assertValidTeams(makeTeam("A", ids("a", 2)), "duo");
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(InvalidTeamsError);
    expect((error as InvalidTeamsError).issues).toEqual([
      { kind: "tooFew", team: "A", count: 2 },
      { kind: "tooFew", team: "B", count: 0 },
    ]);
    expect(() =>
      assertValidTeams(makeTeam("A", ids("a", 3)), "single"),
    ).not.toThrow();
  });

  it("groups players by team", () => {
    const players = [...makeTeam("A", ["a1"]), ...makeTeam("B", ["b1", "b2"])];
    const groups = groupByTeam(players);
    expect(groups.A.map((p) => p.id)).toEqual(["a1"]);
    expect(groups.B.map((p) => p.id)).toEqual(["b1", "b2"]);
  });
});

describe("nicknames (§2)", () => {
  it("accepts a nickname of up to 20 characters", () => {
    expect(validateNickname("Faker", [])).toBeNull();
    expect(validateNickname("x".repeat(20), [])).toBeNull();
  });

  it("rejects an empty or too long nickname", () => {
    expect(validateNickname("   ", [])).toBe("empty");
    expect(validateNickname("x".repeat(21), [])).toBe("tooLong");
  });

  it("rejects a nickname already used in the room, ignoring case and spaces", () => {
    expect(validateNickname(" anna ", ["Anna"])).toBe("taken");
    expect(validateNickname("Bilal", ["Anna"])).toBeNull();
  });
});

describe("balanceTeams", () => {
  it("evens out the teams by moving the last joined players", () => {
    const players = makeTeam("A", ids("a", 7));
    const balanced = balanceTeams(players, "duo");
    expect(balanced.filter((p) => p.team === "A").map((p) => p.id)).toEqual([
      "a1",
      "a2",
      "a3",
      "a4",
    ]);
    expect(balanced.filter((p) => p.team === "B").map((p) => p.id)).toEqual([
      "a5",
      "a6",
      "a7",
    ]);
  });

  it("moves players from B to A too, and leaves balanced teams untouched", () => {
    const fromB = balanceTeams(
      [...makeTeam("A", ["a1"]), ...makeTeam("B", ids("b", 5))],
      "duo",
    );
    expect(fromB.filter((p) => p.team === "A")).toHaveLength(3);
    expect(fromB.filter((p) => p.team === "B")).toHaveLength(3);

    const already = [
      ...makeTeam("A", ids("a", 4)),
      ...makeTeam("B", ids("b", 3)),
    ];
    expect(balanceTeams(already, "duo")).toEqual(already);
  });

  it("does not mutate its input", () => {
    const players = makeTeam("A", ids("a", 6));
    balanceTeams(players, "duo");
    expect(players.every((p) => p.team === "A")).toBe(true);
  });

  it("puts everybody in team A in single format", () => {
    const players = [...makeTeam("A", ["a1"]), ...makeTeam("B", ["b1", "b2"])];
    expect(balanceTeams(players, "single").every((p) => p.team === "A")).toBe(
      true,
    );
  });
});
