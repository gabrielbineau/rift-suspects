import { describe, expect, it } from "vitest";
import { gameAwards, type Award, type GameRoundRecord } from "../awards";
import type { RoleGuess, RoleId } from "../types";

const roles = (entries: Record<string, RoleId>): GameRoundRecord["roles"] =>
  Object.entries(entries).map(([playerId, role]) => ({ playerId, role }));

const guess = (
  voterId: string,
  targetId: string,
  guessedRole: RoleId,
): RoleGuess => ({ voterId, targetId, guessedRole });

const award = (awards: Award[], id: Award["id"]) =>
  awards.find((a) => a.id === id);

// One team of 4: Anna is the Impostor.
const round1: GameRoundRecord = {
  roles: roles({
    anna: "impostor",
    bilal: "superhero",
    chloe: "swindler",
    dylan: "serpentine",
  }),
  guesses: [
    guess("anna", "bilal", "superhero"),
    guess("anna", "chloe", "impostor"),
    guess("anna", "dylan", "droid"),
    guess("bilal", "anna", "impostor"),
    guess("bilal", "chloe", "swindler"),
    guess("bilal", "dylan", "droid"),
    guess("chloe", "anna", "romeo"),
    guess("chloe", "bilal", "impostor"),
    guess("chloe", "dylan", "impostor"),
    guess("dylan", "anna", "droid"),
    guess("dylan", "bilal", "superhero"),
    guess("dylan", "chloe", "impostor"),
  ],
};

describe("gameAwards (REGLES.md §8, end of game)", () => {
  it("names the best detective: most correct votes over the game", () => {
    expect(award(gameAwards([round1]), "detective")).toEqual({
      id: "detective",
      playerIds: ["bilal"],
      value: 2,
    });
  });

  it("adds up every round", () => {
    const round2: GameRoundRecord = {
      roles: roles({ anna: "superhero", bilal: "impostor", chloe: "droid" }),
      guesses: [
        guess("anna", "bilal", "impostor"),
        guess("anna", "chloe", "droid"),
        guess("bilal", "anna", "romeo"),
        guess("bilal", "chloe", "romeo"),
      ],
    };
    // Anna: 1 + 2 = 3, Bilal: 2 + 0 = 2.
    expect(award(gameAwards([round1, round2]), "detective")).toMatchObject({
      playerIds: ["anna"],
      value: 3,
    });
  });

  it("names the most suspected: most « Impostor » votes received", () => {
    // Chloé: 2 (Anna, Dylan), Anna: 1, Bilal: 1, Dylan: 1.
    expect(award(gameAwards([round1]), "mostSuspected")).toEqual({
      id: "mostSuspected",
      playerIds: ["chloe"],
      value: 2,
    });
  });

  it("names the open book: role discovered the most often", () => {
    // Bilal: 2 (Anna, Dylan), Anna: 1, Chloé: 1, Dylan: 1.
    expect(award(gameAwards([round1]), "openBook")).toEqual({
      id: "openBook",
      playerIds: ["bilal"],
      value: 2,
    });
  });

  it("names the stealthiest Impostor: highest share of teammates fooled", () => {
    // Anna was not designated Impostor by Chloé and Dylan: 2 out of 3.
    expect(award(gameAwards([round1]), "stealthiestImpostor")).toEqual({
      id: "stealthiestImpostor",
      playerIds: ["anna"],
      value: 2,
      outOf: 3,
    });
  });

  it("compares Impostors by share first, then by number of teammates fooled", () => {
    const team = (impostor: string, others: string[], fooledBy: string[]) => ({
      roles: roles(
        Object.fromEntries([
          [impostor, "impostor" as RoleId],
          ...others.map((o) => [o, "romeo" as RoleId]),
        ]),
      ),
      guesses: others.map((o) =>
        guess(o, impostor, fooledBy.includes(o) ? "droid" : "impostor"),
      ),
    });
    // x: 1/2, y: 2/2, z: 3/3 → z (same share as y, more teammates fooled).
    const awards = gameAwards([
      team("x", ["a", "b"], ["a"]),
      team("y", ["c", "d"], ["c", "d"]),
      team("z", ["e", "f", "g"], ["e", "f", "g"]),
    ]);
    expect(award(awards, "stealthiestImpostor")).toMatchObject({
      playerIds: ["z"],
      value: 3,
      outOf: 3,
    });
  });

  it("adds up an Impostor's rounds before comparing", () => {
    const asImpostor = (fooled: boolean): GameRoundRecord => ({
      roles: roles({ x: "impostor", a: "romeo" }),
      guesses: [guess("a", "x", fooled ? "droid" : "impostor")],
    });
    expect(
      award(
        gameAwards([asImpostor(true), asImpostor(false)]),
        "stealthiestImpostor",
      ),
    ).toMatchObject({ playerIds: ["x"], value: 1, outOf: 2 });
  });

  it("gives an award to every tied player, in order of first appearance", () => {
    const tied: GameRoundRecord = {
      roles: roles({ a: "impostor", b: "romeo", c: "droid" }),
      guesses: [
        guess("a", "b", "romeo"),
        guess("b", "c", "droid"),
        guess("c", "a", "superhero"),
      ],
    };
    expect(award(gameAwards([tied]), "detective")).toMatchObject({
      playerIds: ["a", "b"],
      value: 1,
    });
  });

  it("gives no award when nobody qualifies", () => {
    const quiet: GameRoundRecord = {
      roles: roles({ a: "impostor", b: "romeo", c: "droid" }),
      guesses: [],
    };
    expect(gameAwards([quiet])).toEqual([]);
    expect(gameAwards([])).toEqual([]);
  });

  it("gives no stealth award to an Impostor everybody spotted", () => {
    const spotted: GameRoundRecord = {
      roles: roles({ a: "impostor", b: "romeo", c: "droid" }),
      guesses: [guess("b", "a", "impostor"), guess("c", "a", "impostor")],
    };
    expect(award(gameAwards([spotted]), "stealthiestImpostor")).toBeUndefined();
  });

  it("ignores missing ballots, votes about oneself and unknown players", () => {
    const odd: GameRoundRecord = {
      roles: roles({ a: "impostor", b: "romeo", c: "droid" }),
      guesses: [
        guess("a", "a", "impostor"),
        guess("ghost", "b", "romeo"),
        guess("b", "ghost", "impostor"),
        // c did not vote: a was fooled by b only, out of 1 vote received.
        guess("b", "a", "droid"),
      ],
    };
    const awards = gameAwards([odd]);
    expect(award(awards, "stealthiestImpostor")).toMatchObject({
      playerIds: ["a"],
      value: 1,
      outOf: 1,
    });
    expect(award(awards, "detective")).toBeUndefined();
    expect(award(awards, "openBook")).toBeUndefined();
    expect(award(awards, "mostSuspected")).toBeUndefined();
  });

  it("lists the awards in a fixed order", () => {
    expect(gameAwards([round1]).map((a) => a.id)).toEqual([
      "detective",
      "stealthiestImpostor",
      "mostSuspected",
      "openBook",
    ]);
  });
});
