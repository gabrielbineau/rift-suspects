import type { Phase, TeamId } from "./types";

/** Base class of every error raised by the engine. `code` is stable and can be mapped to UI text. */
export abstract class GameError extends Error {
  abstract readonly code: string;
}

export type TeamIssue =
  | { kind: "tooFew"; team: TeamId; count: number }
  | { kind: "tooMany"; team: TeamId; count: number }
  | { kind: "teamNotAllowed"; team: TeamId };

export class InvalidTeamsError extends GameError {
  readonly code = "INVALID_TEAMS";
  constructor(readonly issues: TeamIssue[]) {
    super(
      `Invalid teams: ${issues.map((i) => `${i.kind}(${i.team})`).join(", ")}`,
    );
    this.name = "InvalidTeamsError";
  }
}

export class NotEnoughRolesError extends GameError {
  readonly code = "NOT_ENOUGH_ROLES";
  constructor(
    readonly needed: number,
    readonly available: number,
  ) {
    super(
      `Not enough active non-impostor roles: need ${needed}, have ${available}`,
    );
    this.name = "NotEnoughRolesError";
  }
}

export class InvalidTransitionError extends GameError {
  readonly code = "INVALID_TRANSITION";
  constructor(
    readonly from: Phase,
    readonly event: string,
  ) {
    super(`Invalid transition: ${event} from ${from}`);
    this.name = "InvalidTransitionError";
  }
}

export type VoteIssue =
  | "unknownVoter"
  | "selfVote"
  | "notTeammate"
  | "inactiveRole"
  | "duplicateTarget"
  | "missingTarget"
  | "missingRuleCheck"
  | "unexpectedRuleCheck"
  | "duplicateRuleCheck";

export class InvalidVoteError extends GameError {
  readonly code = "INVALID_VOTE";
  constructor(readonly issue: VoteIssue) {
    super(`Invalid vote: ${issue}`);
    this.name = "InvalidVoteError";
  }
}

export class MissingTeamResultError extends GameError {
  readonly code = "MISSING_TEAM_RESULT";
  constructor(readonly team: TeamId) {
    super(`Missing result for team ${team}`);
    this.name = "MissingTeamResultError";
  }
}
