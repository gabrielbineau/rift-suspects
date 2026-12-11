import { randomInt, type Rng } from "./random";
import type { BipolarMood, RoomSettings } from "./types";

/** Switches are planned for the first hour of game: longer games are rare. */
export const BIPOLAR_SCHEDULE_HORIZON_SECONDS = 60 * 60;

/** Gap between two mood switches, set by the host (5 to 7 minutes by default). */
export interface MoodTiming {
  minGapSeconds: number;
  maxGapSeconds: number;
}

export function bipolarTimingFromSettings(
  settings: Pick<RoomSettings, "bipolarMinMinutes" | "bipolarMaxMinutes">,
): MoodTiming {
  return {
    minGapSeconds: settings.bipolarMinMinutes * 60,
    maxGapSeconds: settings.bipolarMaxMinutes * 60,
  };
}

/**
 * Plans the mood switches of the Bipolaire for a round (REGLES.md §4), in
 * seconds after "Top départ". His starting mood holds from the reveal; the
 * first switch comes after a random gap between the minimum and the maximum,
 * then a new random gap before each next one.
 */
export function scheduleMoodSwings(
  rng: Rng,
  timing: MoodTiming,
  horizonSeconds: number = BIPOLAR_SCHEDULE_HORIZON_SECONDS,
): number[] {
  const span = timing.maxGapSeconds - timing.minGapSeconds + 1;
  const gap = () => timing.minGapSeconds + randomInt(rng, span);
  const switches: number[] = [];
  for (let at = gap(); at <= horizonSeconds; at += gap()) switches.push(at);
  return switches;
}

/** Switches received `elapsedSeconds` after the top départ (none before it). */
export function moodSwitchCount(
  switchAtSeconds: readonly number[],
  elapsedSeconds: number | null,
): number {
  if (elapsedSeconds === null) return 0;
  return switchAtSeconds.filter((at) => at <= elapsedSeconds).length;
}

/** Current mood of the Bipolaire: it alternates at each switch. */
export function moodAt(
  startMood: BipolarMood,
  switchAtSeconds: readonly number[],
  elapsedSeconds: number | null,
): BipolarMood {
  const flipped = moodSwitchCount(switchAtSeconds, elapsedSeconds) % 2 === 1;
  if (!flipped) return startMood;
  return startMood === "toxic" ? "goodVibes" : "toxic";
}
