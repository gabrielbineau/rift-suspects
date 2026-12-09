import { unusedWords } from "./content/words";
import { pickOne, type Rng } from "./random";
import type { ScoreLineKey } from "./types";

/** Words are planned for the first hour of game, like the Droïde's orders. */
export const CHATTERBOX_SCHEDULE_HORIZON_SECONDS = 60 * 60;

export interface ScheduledWord {
  word: string;
  /** Seconds after "Top départ" when the word is shown to the Bavard. */
  atSeconds: number;
}

/**
 * Plans the next words of one Bavard (REGLES.md §4): his first word is known
 * from the reveal (`usedWords`), then a new one every `intervalSeconds` after
 * the top départ. No word is repeated: planning stops early if the bank runs
 * out.
 */
export function scheduleChatterboxWords(
  rng: Rng,
  intervalSeconds: number,
  usedWords: readonly string[],
  horizonSeconds: number = CHATTERBOX_SCHEDULE_HORIZON_SECONDS,
): ScheduledWord[] {
  const used = [...usedWords];
  const schedule: ScheduledWord[] = [];
  for (let at = intervalSeconds; at <= horizonSeconds; at += intervalSeconds) {
    const fresh = unusedWords(used);
    if (fresh.length === 0) break;
    const word = pickOne(rng, fresh);
    used.push(word);
    schedule.push({ word, atSeconds: at });
  }
  return schedule;
}

export type WordsBracket = Extract<
  ScoreLineKey,
  "wordsUnder25" | "wordsUnder50" | "wordsOver50" | "wordsOver75"
>;

/**
 * Share of his words the Bavard placed (REGLES.md §7): under 25 %, from 25 %
 * to under 50 %, from 50 % to 75 % included, over 75 %. Null without words.
 */
export function wordsBracket(
  said: number,
  received: number,
): WordsBracket | null {
  if (received <= 0) return null;
  const share = said / received;
  if (share < 0.25) return "wordsUnder25";
  if (share < 0.5) return "wordsUnder50";
  if (share <= 0.75) return "wordsOver50";
  return "wordsOver75";
}
