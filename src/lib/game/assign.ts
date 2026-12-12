import { bipolarTimingFromSettings, scheduleMoodSwings } from "./bipolar";
import { pickWord } from "./content/words";
import { NotEnoughRolesError } from "./errors";
import { pickOne, shuffle, type Rng } from "./random";
import { IMPOSTOR_ROLE } from "./roles";
import { activeRolesOf } from "./settings";
import { assertValidTeams, groupByTeam, teamsInPlay } from "./teams";
import type {
  Player,
  RoleAssignment,
  RoleId,
  RoomSettings,
  SecretInfo,
} from "./types";

/** Number of impostors of a team (REGLES.md §3): 2 only for a team of 5 with the setting on. */
export function impostorCount(
  teamSize: number,
  impostorsPerTeam: RoomSettings["impostorsPerTeam"],
): number {
  return impostorsPerTeam === 2 && teamSize === 5 ? 2 : 1;
}

/** Impostors dealt to a team: none when the host turned the Impostor off. */
function impostorsOfTeam(teamSize: number, settings: RoomSettings): number {
  return activeRolesOf(settings).includes(IMPOSTOR_ROLE)
    ? impostorCount(teamSize, settings.impostorsPerTeam)
    : 0;
}

/** The active roles other than the Impostor: the pool the other players draw from. */
export function nonImpostorRoles(
  settings: Pick<RoomSettings, "gameMode" | "activeRoles">,
): RoleId[] {
  return activeRolesOf(settings).filter((r) => r !== IMPOSTOR_ROLE);
}

/**
 * Non-impostor active roles needed to fill the team that needs the most.
 * With duplicate roles, a single one is enough: it can be dealt to everybody.
 */
export function requiredRoles(
  players: readonly Player[],
  settings: RoomSettings,
): number {
  const groups = groupByTeam(players);
  const slots = Math.max(
    0,
    ...teamsInPlay(settings.format).map((team) => {
      const size = groups[team].length;
      return size - impostorsOfTeam(size, settings);
    }),
  );
  return settings.duplicateRoles ? Math.min(1, slots) : slots;
}

export function assertEnoughRoles(
  players: readonly Player[],
  settings: RoomSettings,
): void {
  const needed = requiredRoles(players, settings);
  const available = nonImpostorRoles(settings).length;
  if (available < needed) throw new NotEnoughRolesError(needed, available);
}

/**
 * Distributes the secret roles, team by team (REGLES.md §3).
 * Randomness only comes from `rng`, so a seeded rng gives a reproducible result.
 * Returns the assignments in the order of `players`.
 */
export function assignRoles(
  players: readonly Player[],
  settings: RoomSettings,
  rng: Rng,
): RoleAssignment[] {
  assertValidTeams(players, settings.format);
  assertEnoughRoles(players, settings);

  const groups = groupByTeam(players);
  const byPlayer = new Map<string, RoleAssignment>();

  for (const team of teamsInPlay(settings.format)) {
    const members = shuffle(rng, groups[team]);
    const impostors = impostorsOfTeam(members.length, settings);
    const pool = nonImpostorRoles(settings);
    const slots = members.length - impostors;
    const others = settings.duplicateRoles
      ? Array.from({ length: slots }, () => pickOne(rng, pool))
      : shuffle(rng, pool).slice(0, slots);
    const roles: RoleId[] = [
      ...Array<RoleId>(impostors).fill(IMPOSTOR_ROLE),
      ...others,
    ];

    const teamAssignments = members.map((player, i): RoleAssignment => ({
      playerId: player.id,
      team,
      role: roles[i] as RoleId,
      secret: null,
    }));
    for (const assignment of teamAssignments) {
      assignment.secret = secretFor(assignment, teamAssignments, settings, rng);
      byPlayer.set(assignment.playerId, assignment);
    }
  }

  return players.map((p) => byPlayer.get(p.id) as RoleAssignment);
}

function secretFor(
  self: RoleAssignment,
  team: readonly RoleAssignment[],
  settings: RoomSettings,
  rng: Rng,
): SecretInfo | null {
  const teammates = team.filter((a) => a.playerId !== self.playerId);
  switch (self.role) {
    case "romeo":
      return { kind: "romeo", soulmateId: pickOne(rng, teammates).playerId };
    case "oracle": {
      const target = pickOne(
        rng,
        teammates.filter((a) => a.role !== IMPOSTOR_ROLE),
      );
      return {
        kind: "oracle",
        targetId: target.playerId,
        targetRole: target.role,
      };
    }
    case "chatterbox":
      return { kind: "chatterbox", word: pickWord(rng) };
    case "twoFace":
      return { kind: "twoFace", startMode: rng() < 0.5 ? "ally" : "impostor" };
    case "bipolar":
      return {
        kind: "bipolar",
        startMood: rng() < 0.5 ? "toxic" : "goodVibes",
        switchAtSeconds: scheduleMoodSwings(
          rng,
          bipolarTimingFromSettings(settings),
        ),
      };
    default:
      return null;
  }
}
