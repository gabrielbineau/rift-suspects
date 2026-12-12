/**
 * Core types of the game engine. Pure TypeScript: no runtime dependency.
 * Rules: docs/REGLES.md
 */

export const ROLE_IDS = [
  "impostor",
  "superhero",
  "serpentine",
  "droid",
  "twoFace",
  "romeo",
  "swindler",
  "oracle",
  "chatterbox",
  "neophyte",
  "mime",
  "thief",
  "bipolar",
] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export const TEAM_IDS = ["A", "B"] as const;
export type TeamId = (typeof TEAM_IDS)[number];

/** Kind of LoL game played: Draft (Summoner's Rift) or ARAM (REGLES.md §2). */
export const GAME_MODES = ["draft", "aram"] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const ROOM_FORMATS = ["single", "duo"] as const;
export type RoomFormat = (typeof ROOM_FORMATS)[number];

export const PHASES = [
  "LOBBY",
  "REVEAL",
  "PLAYING",
  "STATS",
  "VOTING",
  "SCORING",
  "FINISHED",
] as const;
export type Phase = (typeof PHASES)[number];

/** A player of the room. Strangers of the LoL game never exist for the engine. */
export interface Player {
  id: string;
  nickname: string;
  team: TeamId;
}

export type TwoFaceMode = "ally" | "impostor";

export const BIPOLAR_MOODS = ["toxic", "goodVibes"] as const;
export type BipolarMood = (typeof BIPOLAR_MOODS)[number];

/** Secret information only ever sent to the player who owns the role. */
export type SecretInfo =
  | { kind: "romeo"; soulmateId: string }
  | { kind: "oracle"; targetId: string; targetRole: RoleId }
  | { kind: "chatterbox"; word: string }
  | { kind: "twoFace"; startMode: TwoFaceMode }
  /** Switches in seconds after the top départ, planned when roles are dealt. */
  | {
      kind: "bipolar";
      startMood: BipolarMood;
      switchAtSeconds: number[];
    };

export interface RoleAssignment {
  playerId: string;
  team: TeamId;
  role: RoleId;
  secret: SecretInfo | null;
}

export interface ScoringScale {
  universal: {
    correctGuess: number;
    wrongGuess: number;
    discovered: number;
    undiscovered: number;
  };
  impostor: { win: number; loss: number; notDesignatedImpostor: number };
  superhero: {
    win: number;
    loss: number;
    topDamage: number;
    topAssists: number;
    topKills: number;
  };
  serpentine: {
    win: number;
    loss: number;
    topDamage: number;
    topDeaths: number;
  };
  twoFace: { goodTiming: number };
  romeo: { win: number; loss: number; ruleRespected: number };
  droid: { win: number; loss: number; ruleRespected: number };
  swindler: { win: number; loss: number; designatedImpostor: number };
  oracle: { win: number; loss: number };
  neophyte: { win: number; loss: number };
  mime: { win: number; loss: number };
  thief: { win: number; loss: number; topKills: number; fewestDamage: number };
  bipolar: { win: number; loss: number };
  /** Words placed, out of the words received (only when nobody spotted him). */
  chatterbox: {
    win: number;
    loss: number;
    wordsUnder25: number;
    wordsUnder50: number;
    wordsOver50: number;
    wordsOver75: number;
  };
}

export interface RoomSettings {
  format: RoomFormat;
  /** Draft or ARAM: chooses the roles and the Droïde's orders in play. */
  gameMode: GameMode;
  /** Active roles of each mode; only the chosen mode's list is used. */
  activeRoles: Record<GameMode, RoleId[]>;
  /** 2 only applies to teams of 5 players; smaller teams always get 1. */
  impostorsPerTeam: 1 | 2;
  /** Several players of a team may get the same non-impostor role (REGLES.md §3). */
  duplicateRoles: boolean;
  rounds: number;
  /** The debate happens during the vote: there is no separate debate phase. */
  votingSeconds: number;
  /** Droïde: a new order every min to max minutes, at random (REGLES.md §4). */
  droidOrderMinMinutes: number;
  droidOrderMaxMinutes: number;
  /** Double-face: switches sides every N minutes. */
  twoFaceSwitchMinutes: number;
  /** Bipolaire: switches mood every min to max minutes, at random. */
  bipolarMinMinutes: number;
  bipolarMaxMinutes: number;
  /** Bavard: a new secret word every N minutes. */
  chatterboxWordMinutes: number;
  /** When true, the team votes on whether Roméo, Droïde and Bavard respected their rule. */
  votedRuleChecks: boolean;
  scoring: ScoringScale;
}

export interface RoundState {
  phase: Phase;
  /** 0 in the lobby, then 1-based. */
  round: number;
  totalRounds: number;
}

export type GameOutcome = "win" | "loss";

export interface TeamResult {
  team: TeamId;
  outcome: GameOutcome;
  durationSeconds: number;
}

export interface PlayerStats {
  playerId: string;
  kills: number;
  deaths: number;
  assists: number;
  damage: number;
}

export interface RoleGuess {
  voterId: string;
  targetId: string;
  guessedRole: RoleId;
}

/** "Did they respect their rule?" vote, only used when `votedRuleChecks` is on. */
export interface RuleCheck {
  voterId: string;
  targetId: string;
  respected: boolean;
}

export const SCORE_LINE_KEYS = [
  "correctGuess",
  "wrongGuess",
  "discovered",
  "undiscovered",
  "win",
  "loss",
  "notDesignatedImpostor",
  "designatedImpostor",
  "topDamage",
  "topAssists",
  "topKills",
  "topDeaths",
  "fewestDamage",
  "goodTiming",
  "ruleRespected",
  "wordsUnder25",
  "wordsUnder50",
  "wordsOver50",
  "wordsOver75",
] as const;
export type ScoreLineKey = (typeof SCORE_LINE_KEYS)[number];

/** One line of the score breakdown, e.g. "2 × correct guess = +2". */
export interface ScoreLine {
  key: ScoreLineKey;
  count: number;
  pointsEach: number;
  points: number;
  /** Bavard's lines: words placed out of the words received. */
  words?: { said: number; received: number };
}

/** The Bavard's words of a round: received, and ticked as placed (REGLES.md §7). */
export interface ChatterboxWords {
  playerId: string;
  received: number;
  said: number;
}

export interface RoundScore {
  playerId: string;
  role: RoleId;
  points: number;
  breakdown: ScoreLine[];
}
