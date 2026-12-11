import { bipolarTimingFromSettings, scheduleMoodSwings } from "./bipolar";
import { pickWord } from "./content/words";
import { NotEnoughRolesError } from "./errors";
import { pickOne, shuffle, type Rng } from "./random";
import { MANDATORY_ROLE } from "./roles";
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

function nonImpostorRoles(settings: RoomSettings): RoleId[] {
  return activeRolesOf(settings).filter((r) => r !== MANDATORY_ROLE);
}

/** Non-impostor active roles needed to fill the team that needs the most. */
export function requiredRoles(
  players: readonly Player[],
  settings: RoomSettings,
): number {
  const groups = groupByTeam(players);
  return Math.max(
    0,
    ...teamsInPlay(settings.format).map((team) => {
      const size = groups[team].length;
      return size - impostorCount(size, settings.impostorsPerTeam);
    }),
  );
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
    const impostors = impostorCount(members.length, settings.impostorsPerTeam);
    const others = shuffle(rng, nonImpostorRoles(settings)).slice(
      0,
      members.length - impostors,
    );
    const roles: RoleId[] = [
      ...Array<RoleId>(impostors).fill(MANDATORY_ROLE),
      ...others,
    ];

    const teamAssignments = members.map((player, i): RoleAssignment => ({
      playerId: player.id,
      team,
      role: roles[i] as RoleId,
      secret: null,
    }));
    for (const assignment of teamAssignments) {
      assignment.secret = secretFor(
        assignment,
        teamAssignments,
        settings,
        rng,
      );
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
        teammates.filter((a) => a.role !== MANDATORY_ROLE),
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
