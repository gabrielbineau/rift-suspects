import { InvalidTeamsError, type TeamIssue } from "./errors";
import type { Player, RoomFormat, TeamId } from "./types";

export const TEAM_MIN_PLAYERS = 3;
export const TEAM_MAX_PLAYERS = 5;
export const NICKNAME_MAX_LENGTH = 20;

/** Teams that exist in a format: only A in "single", A and B in "duo". */
export function teamsInPlay(format: RoomFormat): TeamId[] {
  return format === "single" ? ["A"] : ["A", "B"];
}

export function groupByTeam<T extends { team: TeamId }>(
  items: readonly T[],
): Record<TeamId, T[]> {
  const groups: Record<TeamId, T[]> = { A: [], B: [] };
  for (const item of items) groups[item.team].push(item);
  return groups;
}

/** Lists every problem preventing the round from starting (REGLES.md §2). Empty means valid. */
export function validateTeams(
  players: readonly Player[],
  format: RoomFormat,
): TeamIssue[] {
  const groups = groupByTeam(players);
  const allowed = teamsInPlay(format);
  const issues: TeamIssue[] = [];
  for (const team of ["A", "B"] as const) {
    const count = groups[team].length;
    if (!allowed.includes(team)) {
      if (count > 0) issues.push({ kind: "teamNotAllowed", team });
      continue;
    }
    if (count < TEAM_MIN_PLAYERS) issues.push({ kind: "tooFew", team, count });
    if (count > TEAM_MAX_PLAYERS) issues.push({ kind: "tooMany", team, count });
  }
  return issues;
}

export function assertValidTeams(
  players: readonly Player[],
  format: RoomFormat,
): void {
  const issues = validateTeams(players, format);
  if (issues.length > 0) throw new InvalidTeamsError(issues);
}

export type NicknameIssue = "empty" | "tooLong" | "taken";

/** Nicknames are trimmed, 1 to 20 characters and unique in the room (case-insensitive). */
export function validateNickname(
  nickname: string,
  takenNicknames: readonly string[],
): NicknameIssue | null {
  const trimmed = nickname.trim();
  if (trimmed.length === 0) return "empty";
  if ([...trimmed].length > NICKNAME_MAX_LENGTH) return "tooLong";
  const key = trimmed.toLocaleLowerCase("fr");
  if (takenNicknames.some((n) => n.trim().toLocaleLowerCase("fr") === key))
    return "taken";
  return null;
}

/**
 * Evens out team sizes (difference of at most 1) while moving as few players as possible.
 * The most recently joined players of the larger team are moved first.
 * In "single" format everybody goes to team A.
 */
export function balanceTeams(
  players: readonly Player[],
  format: RoomFormat,
): Player[] {
  if (format === "single") return players.map((p) => ({ ...p, team: "A" }));

  const result = players.map((p) => ({ ...p }));
  const countOf = (team: TeamId) =>
    result.filter((p) => p.team === team).length;
  let a = countOf("A");
  let b = countOf("B");
  while (Math.abs(a - b) > 1) {
    const from: TeamId = a > b ? "A" : "B";
    const to: TeamId = from === "A" ? "B" : "A";
    const mover = result.findLast((p) => p.team === from);
    if (!mover) break;
    mover.team = to;
    if (from === "A") {
      a--;
      b++;
    } else {
      b--;
      a++;
    }
  }
  return result;
}
