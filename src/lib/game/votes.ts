import { z } from "zod";
import { InvalidVoteError } from "./errors";
import { MANDATORY_ROLE } from "./roles";
import {
  ROLE_IDS,
  type RoleAssignment,
  type RoleGuess,
  type RoleId,
  type RuleCheck,
  type TeamId,
} from "./types";

type Member = { playerId: string; team: TeamId };

/** Shape of a ballot sent by a client (REGLES.md §6). Checked further by `validateBallot`. */
export const ballotSchema = z
  .array(
    z.object({
      targetId: z.string().min(1),
      guessedRole: z.enum(ROLE_IDS),
    }),
  )
  .max(4);
export type Ballot = z.infer<typeof ballotSchema>;

/**
 * Validates a full ballot: one active role for EACH teammate, never for oneself
 * nor for a player of another team. Throws InvalidVoteError otherwise.
 */
export function validateBallot(input: {
  voterId: string;
  ballot: Ballot;
  members: readonly Member[];
  activeRoles: readonly RoleId[];
}): RoleGuess[] {
  const { voterId, ballot, members, activeRoles } = input;
  const voter = members.find((m) => m.playerId === voterId);
  if (!voter) throw new InvalidVoteError("unknownVoter");

  const teammates = members.filter(
    (m) => m.team === voter.team && m.playerId !== voterId,
  );
  const seen = new Set<string>();
  for (const { targetId, guessedRole } of ballot) {
    if (targetId === voterId) throw new InvalidVoteError("selfVote");
    if (!teammates.some((m) => m.playerId === targetId))
      throw new InvalidVoteError("notTeammate");
    if (!activeRoles.includes(guessedRole))
      throw new InvalidVoteError("inactiveRole");
    if (seen.has(targetId)) throw new InvalidVoteError("duplicateTarget");
    seen.add(targetId);
  }
  if (seen.size !== teammates.length)
    throw new InvalidVoteError("missingTarget");

  return ballot.map((g) => ({ voterId, ...g }));
}

export interface VoteTally {
  /** Number of teammates (the other members of the team). */
  teammates: number;
  /** Whether this player submitted a ballot. A missing ballot is neutral. */
  voted: boolean;
  correctGuesses: number;
  wrongGuesses: number;
  /** Teammates who gave this player their real role. */
  discoveredBy: string[];
  /** Teammates who did not (including those who did not vote). */
  notDiscoveredBy: string[];
  /** Teammates who gave this player the Impostor role. */
  designatedImpostorBy: string[];
  /** Teammates who did not (including those who did not vote). */
  notDesignatedImpostorBy: string[];
}

/**
 * Per-player results of the vote (REGLES.md §6), computed team by team.
 * Guesses between players of different teams, or about oneself, are ignored.
 */
export function tallyVotes(
  assignments: readonly RoleAssignment[],
  guesses: readonly RoleGuess[],
): Map<string, VoteTally> {
  const byId = new Map(assignments.map((a) => [a.playerId, a]));
  const isTeamGuess = (g: RoleGuess) => {
    const voter = byId.get(g.voterId);
    const target = byId.get(g.targetId);
    return (
      !!voter &&
      !!target &&
      voter.team === target.team &&
      g.voterId !== g.targetId
    );
  };
  const valid = guesses.filter(isTeamGuess);

  const tallies = new Map<string, VoteTally>();
  for (const self of assignments) {
    const teammates = assignments.filter(
      (a) => a.team === self.team && a.playerId !== self.playerId,
    );
    const given = valid.filter((g) => g.voterId === self.playerId);
    const received = valid.filter((g) => g.targetId === self.playerId);
    const guessOf = (voterId: string) =>
      received.find((g) => g.voterId === voterId)?.guessedRole;

    const discoveredBy = teammates
      .filter((t) => guessOf(t.playerId) === self.role)
      .map((t) => t.playerId);
    const designatedImpostorBy = teammates
      .filter((t) => guessOf(t.playerId) === MANDATORY_ROLE)
      .map((t) => t.playerId);
    const correctGuesses = given.filter(
      (g) => byId.get(g.targetId)?.role === g.guessedRole,
    ).length;

    tallies.set(self.playerId, {
      teammates: teammates.length,
      voted: given.length > 0,
      correctGuesses,
      wrongGuesses: given.length - correctGuesses,
      discoveredBy,
      notDiscoveredBy: teammates
        .map((t) => t.playerId)
        .filter((id) => !discoveredBy.includes(id)),
      designatedImpostorBy,
      notDesignatedImpostorBy: teammates
        .map((t) => t.playerId)
        .filter((id) => !designatedImpostorBy.includes(id)),
    });
  }
  return tallies;
}

/**
 * "Did they respect their rule?" vote (option `votedRuleChecks`, REGLES.md §7).
 * Teammates vote, never the player concerned. Respected if yes ≥ no; with no vote at all, respected.
 */
export function isRuleRespected(
  targetId: string,
  assignments: readonly RoleAssignment[],
  checks: readonly RuleCheck[],
): boolean {
  const target = assignments.find((a) => a.playerId === targetId);
  if (!target) return true;
  const teammateIds = new Set(
    assignments
      .filter((a) => a.team === target.team && a.playerId !== targetId)
      .map((a) => a.playerId),
  );
  // One vote per voter: the last one wins.
  const votes = new Map<string, boolean>();
  for (const c of checks) {
    if (c.targetId === targetId && teammateIds.has(c.voterId))
      votes.set(c.voterId, c.respected);
  }
  const yes = [...votes.values()].filter(Boolean).length;
  return yes >= votes.size - yes;
}
