import { z } from "zod";
import type { PlayerStats, TeamId } from "./types";

export const STAT_KEYS = ["kills", "deaths", "assists", "damage"] as const;
export type StatKey = (typeof STAT_KEYS)[number];

/** Player ids that are first of their team for each stat. Ties are all first. */
export type TeamLeaders = Record<StatKey, string[]>;

/** Leaders among the stats of ONE team (REGLES.md §5). */
export function teamLeaders(stats: readonly PlayerStats[]): TeamLeaders {
  const leaders = {} as TeamLeaders;
  for (const key of STAT_KEYS) {
    const best = Math.max(...stats.map((s) => s[key]));
    leaders[key] = stats.filter((s) => s[key] === best).map((s) => s.playerId);
  }
  return leaders;
}

/**
 * Player ids that are last of ONE team for each stat, e.g. the fewest damage
 * of the Voleur (REGLES.md §5). Ties are all last.
 */
export function teamTrailers(stats: readonly PlayerStats[]): TeamLeaders {
  const trailers = {} as TeamLeaders;
  for (const key of STAT_KEYS) {
    const lowest = Math.min(...stats.map((s) => s[key]));
    trailers[key] = stats
      .filter((s) => s[key] === lowest)
      .map((s) => s.playerId);
  }
  return trailers;
}

/** Leaders of each team. Stats of anyone who is not in `members` are ignored. */
export function leadersByTeam(
  members: readonly { playerId: string; team: TeamId }[],
  stats: readonly PlayerStats[],
): Record<TeamId, TeamLeaders> {
  const teamOf = new Map(members.map((m) => [m.playerId, m.team]));
  const statsOf = (team: TeamId) =>
    stats.filter((s) => teamOf.get(s.playerId) === team);
  return { A: teamLeaders(statsOf("A")), B: teamLeaders(statsOf("B")) };
}

/** Last of each team for each stat. Stats of anyone who is not in `members` are ignored. */
export function trailersByTeam(
  members: readonly { playerId: string; team: TeamId }[],
  stats: readonly PlayerStats[],
): Record<TeamId, TeamLeaders> {
  const teamOf = new Map(members.map((m) => [m.playerId, m.team]));
  const statsOf = (team: TeamId) =>
    stats.filter((s) => teamOf.get(s.playerId) === team);
  return { A: teamTrailers(statsOf("A")), B: teamTrailers(statsOf("B")) };
}

export const MAX_KDA = 999;
export const MAX_DAMAGE = 9_999_999;

/** A player's stats as entered from LoL's end screen (REGLES.md §5). */
export const statsInputSchema = z.object({
  kills: z.number().int().min(0).max(MAX_KDA),
  deaths: z.number().int().min(0).max(MAX_KDA),
  assists: z.number().int().min(0).max(MAX_KDA),
  damage: z.number().int().min(0).max(MAX_DAMAGE),
});
export type StatsInput = z.infer<typeof statsInputSchema>;

/**
 * Stats of every player of the round, in `playerIds` order. Players who
 * entered nothing get 0 everywhere; anyone else is ignored.
 */
export function fillMissingStats(
  playerIds: readonly string[],
  stats: readonly PlayerStats[],
): PlayerStats[] {
  return playerIds.map(
    (playerId) =>
      stats.find((s) => s.playerId === playerId) ?? {
        playerId,
        kills: 0,
        deaths: 0,
        assists: 0,
        damage: 0,
      },
  );
}
