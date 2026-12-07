import { describe, expect, it } from "vitest";
import { rankByScore } from "../ranking";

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
