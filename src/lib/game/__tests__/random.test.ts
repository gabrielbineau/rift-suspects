import { describe, expect, it } from "vitest";
import { pickOne, randomInt, shuffle } from "../random";
import { seededRng } from "./helpers";

describe("random helpers", () => {
  it("randomInt stays in range, even with an rng returning 1", () => {
    expect(randomInt(() => 0, 5)).toBe(0);
    expect(randomInt(() => 0.999, 5)).toBe(4);
    expect(randomInt(() => 1, 5)).toBe(4);
  });

  it("pickOne picks an element and refuses an empty list", () => {
    expect(pickOne(() => 0.5, ["a", "b", "c"])).toBe("b");
    expect(() => pickOne(() => 0, [])).toThrow(RangeError);
  });

  it("shuffle keeps every element and is reproducible with a seed", () => {
    const items = [1, 2, 3, 4, 5, 6];
    const shuffled = shuffle(seededRng(42), items);
    expect([...shuffled].sort()).toEqual(items);
    expect(shuffle(seededRng(42), items)).toEqual(shuffled);
    expect(items).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
