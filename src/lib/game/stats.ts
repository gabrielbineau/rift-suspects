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
