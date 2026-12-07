import { z } from "zod";
import { teamsInPlay } from "./teams";
import {
  TEAM_IDS,
  type GameOutcome,
  type RoomFormat,
  type TeamId,
  type TeamResult,
} from "./types";

/** Longest game duration the host can enter (3 hours). */
export const MAX_GAME_SECONDS = 3 * 60 * 60;

/** A team's end of game as entered by the host (REGLES.md §5). */
export const teamResultInputSchema = z.object({
  team: z.enum(TEAM_IDS),
  outcome: z.enum(["win", "loss"]),
  durationSeconds: z.number().int().min(0).max(MAX_GAME_SECONDS),
}) satisfies z.ZodType<TeamResult>;

export function oppositeOutcome(outcome: GameOutcome): GameOutcome {
  return outcome === "win" ? "loss" : "win";
}

/**
 * Results to store when the host enters one team's result. With "same game"
 * (2 teams playing each other), the other team gets the opposite outcome and
 * the same duration (REGLES.md §5).
 */
export function resultsToSave(
  result: TeamResult,
  format: RoomFormat,
  sameGame: boolean,
): TeamResult[] {
  if (format !== "duo" || !sameGame) return [result];
  const other: TeamId = result.team === "A" ? "B" : "A";
  return [
    result,
    {
      team: other,
      outcome: oppositeOutcome(result.outcome),
      durationSeconds: result.durationSeconds,
    },
  ];
}

export interface TeamResultDraft {
  team: TeamId;
  outcome: GameOutcome | null;
  durationSeconds: number | null;
}

/** Teams in play that still miss an outcome or a duration. */
export function missingTeamResults(
  format: RoomFormat,
  drafts: readonly TeamResultDraft[],
): TeamId[] {
  return teamsInPlay(format).filter((team) => {
    const draft = drafts.find((d) => d.team === team);
    return !draft || draft.outcome === null || draft.durationSeconds === null;
  });
}

/**
 * Game duration measured by the site's clock, from « Top départ » to the end
 * of the game, used to prefill the host's form. Null if the clock never started.
 */
export function gameDurationSeconds(
  startedAtMs: number | null,
  endedAtMs: number,
): number | null {
  if (startedAtMs === null) return null;
  const seconds = Math.floor((endedAtMs - startedAtMs) / 1000);
  return Math.min(MAX_GAME_SECONDS, Math.max(0, seconds));
}
