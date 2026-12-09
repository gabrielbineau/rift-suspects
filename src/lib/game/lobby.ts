import { requiredRoles } from "./assign";
import { randomInt, type Rng } from "./random";
import { MANDATORY_ROLE } from "./roles";
import { activeRolesOf } from "./settings";
import {
  groupByTeam,
  TEAM_MAX_PLAYERS,
  TEAM_MIN_PLAYERS,
  teamsInPlay,
} from "./teams";
import type { Player, RoomFormat, RoomSettings, TeamId } from "./types";

/** Room codes avoid look-alike characters (0/O, 1/I/L) so they can be read aloud. */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 5;

export function generateRoomCode(rng: Rng): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[randomInt(rng, ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

/** Maximum number of players in a room: 5 per team in play (REGLES.md §2). */
export function roomCapacity(format: RoomFormat): number {
  return teamsInPlay(format).length * TEAM_MAX_PLAYERS;
}

/**
 * Team given to a player who joins: A in single format, the smaller team in
 * duo format (A on a tie). Null when every team in play is full.
 */
export function teamForNewPlayer(
  players: readonly Pick<Player, "team">[],
  format: RoomFormat,
): TeamId | null {
  const groups = groupByTeam(players);
  const open = teamsInPlay(format).filter(
    (team) => groups[team].length < TEAM_MAX_PLAYERS,
  );
  if (open.length === 0) return null;
  return open.reduce((best, team) =>
    groups[team].length < groups[best].length ? team : best,
  );
}

/** Who becomes host when the host leaves: the earliest joined player (ties: smallest id). */
export function nextHost(
  players: readonly { id: string; joinedAt: string }[],
): string | null {
  const sorted = [...players].sort(
    (a, b) =>
      Date.parse(a.joinedAt) - Date.parse(b.joinedAt) ||
      a.id.localeCompare(b.id),
  );
  return sorted[0]?.id ?? null;
}

export interface TeamStatus {
  team: TeamId;
  count: number;
  min: number;
  max: number;
  valid: boolean;
}

export interface LobbyStatus {
  teams: TeamStatus[];
  /** Players in a team that is not in play (team B in single format). */
  strayPlayers: number;
  /** Non-impostor active roles: needed to fill the largest team, and available. */
  roles: { needed: number; available: number; valid: boolean };
  ready: boolean;
}

/** Everything the lobby shows to tell whether the round can start (REGLES.md §2 and §3). */
export function lobbyStatus(
  players: readonly Player[],
  settings: RoomSettings,
): LobbyStatus {
  const groups = groupByTeam(players);
  const inPlay = teamsInPlay(settings.format);
  const teams = inPlay.map((team): TeamStatus => {
    const count = groups[team].length;
    return {
      team,
      count,
      min: TEAM_MIN_PLAYERS,
      max: TEAM_MAX_PLAYERS,
      valid: count >= TEAM_MIN_PLAYERS && count <= TEAM_MAX_PLAYERS,
    };
  });
  const strayPlayers = players.filter((p) => !inPlay.includes(p.team)).length;
  const needed = requiredRoles(players, settings);
  const available = activeRolesOf(settings).filter(
    (r) => r !== MANDATORY_ROLE,
  ).length;
  const roles = { needed, available, valid: available >= needed };
  return {
    teams,
    strayPlayers,
    roles,
    ready: teams.every((t) => t.valid) && strayPlayers === 0 && roles.valid,
  };
}
