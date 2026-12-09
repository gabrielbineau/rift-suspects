import { describe, expect, it } from "vitest";
import {
  CHATTERBOX_SCHEDULE_HORIZON_SECONDS,
  scheduleChatterboxWords,
  wordsBracket,
} from "../chatterbox";
import { SECRET_WORDS } from "../content/words";
import type { Rng } from "../random";

function seeded(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

describe("Bavard words schedule (§4: a new word every N minutes)", () => {
  it("sends a new word at each interval after the top départ, the first word being known at the reveal", () => {
    const schedule = scheduleChatterboxWords(seeded(1), 5 * 60, ["aubergine"]);
    expect(schedule.slice(0, 3).map((w) => w.atSeconds)).toEqual([
      300, 600, 900,
    ]);
  });

  it("covers the first hour of game and stops there", () => {
    const schedule = scheduleChatterboxWords(seeded(2), 5 * 60, []);
    expect(schedule).toHaveLength(
      Math.floor(CHATTERBOX_SCHEDULE_HORIZON_SECONDS / 300),
    );
    expect(schedule.at(-1)?.atSeconds).toBe(CHATTERBOX_SCHEDULE_HORIZON_SECONDS);
    expect(scheduleChatterboxWords(seeded(2), 5 * 60, [], 599)).toHaveLength(
      1,
    );
  });

  it("never repeats a word, nor the first one, and stops when the bank runs out", () => {
    const first = SECRET_WORDS[0]!;
    const schedule = scheduleChatterboxWords(seeded(3), 5 * 60, [first]);
    const words = schedule.map((w) => w.word);
    expect(words).not.toContain(first);
    expect(new Set(words).size).toBe(words.length);

    // A word every minute for an hour needs 60 words: more than the bank minus the first.
    const everyMinute = scheduleChatterboxWords(seeded(4), 60, [first]);
    expect(everyMinute.length).toBe(Math.min(60, SECRET_WORDS.length - 1));
    expect(new Set(everyMinute.map((w) => w.word)).size).toBe(
      everyMinute.length,
    );
  });

  it("only uses words from the bank, and is deterministic for a given rng", () => {
    for (const { word } of scheduleChatterboxWords(seeded(5), 300, []))
      expect(SECRET_WORDS).toContain(word);
    expect(scheduleChatterboxWords(seeded(6), 300, [])).toEqual(
      scheduleChatterboxWords(seeded(6), 300, []),
    );
  });
});

describe("Bavard words bracket (§7)", () => {
  it("less than 25 % of the words placed", () => {
    expect(wordsBracket(0, 4)).toBe("wordsUnder25");
    expect(wordsBracket(1, 5)).toBe("wordsUnder25");
  });

  it("from 25 % to less than 50 %", () => {
    expect(wordsBracket(1, 4)).toBe("wordsUnder50");
    expect(wordsBracket(2, 5)).toBe("wordsUnder50");
  });

  it("from 50 % to 75 % included", () => {
    expect(wordsBracket(2, 4)).toBe("wordsOver50");
    expect(wordsBracket(3, 4)).toBe("wordsOver50");
    expect(wordsBracket(3, 5)).toBe("wordsOver50");
  });

  it("more than 75 %", () => {
    expect(wordsBracket(4, 5)).toBe("wordsOver75");
    expect(wordsBracket(4, 4)).toBe("wordsOver75");
  });

  it("no bracket when no word was received", () => {
    expect(wordsBracket(0, 0)).toBeNull();
  });
});
