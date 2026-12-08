import { describe, expect, it } from "vitest";
import { podium, rankByScore } from "../ranking";

describe("rankByScore (general ranking)", () => {
  it("sorts by score, highest first", () => {
    const ranked = rankByScore([
      { id: "a", score: 1 },
      { id: "b", score: 7 },
      { id: "c", score: -2 },
    ]);
    expect(ranked.map((r) => [r.id, r.rank])).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 3],
    ]);
  });

  it("gives tied players the same rank and skips the next ones", () => {
    const ranked = rankByScore([
      { id: "a", score: 3 },
      { id: "b", score: 5 },
      { id: "c", score: 5 },
      { id: "d", score: 0 },
    ]);
    expect(ranked.map((r) => [r.id, r.rank])).toEqual([
      ["b", 1],
      ["c", 1],
      ["a", 3],
      ["d", 4],
    ]);
  });

  it("keeps the input order between tied players and does not mutate it", () => {
    const input = [
      { id: "x", score: 0 },
      { id: "y", score: 0 },
    ];
    expect(rankByScore(input).map((r) => r.id)).toEqual(["x", "y"]);
    expect(input).toEqual([
      { id: "x", score: 0 },
      { id: "y", score: 0 },
    ]);
  });

  it("returns an empty ranking for nobody", () => {
    expect(rankByScore([])).toEqual([]);
  });
});

describe("podium (end of game)", () => {
  it("keeps the players ranked 1st to 3rd, ties included", () => {
    const ranked = rankByScore([
      { id: "a", score: 9 },
      { id: "b", score: 5 },
      { id: "c", score: 5 },
      { id: "d", score: 2 },
      { id: "e", score: 1 },
    ]);
    expect(podium(ranked).map((r) => [r.id, r.rank])).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 2],
    ]);
  });

  it("keeps everyone tied for 3rd", () => {
    const ranked = rankByScore([
      { id: "a", score: 3 },
      { id: "b", score: 2 },
      { id: "c", score: 1 },
      { id: "d", score: 1 },
    ]);
    expect(podium(ranked).map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  });
});
