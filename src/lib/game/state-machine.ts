import { InvalidTransitionError } from "./errors";
import type { Phase, RoundState } from "./types";

export const GAME_EVENTS = [
  /** Host clicks "Lancer". */
  "START_GAME",
  /** Everyone has seen their role, or the host forces it. */
  "END_REVEAL",
  /** Host clicks "Partie terminée". */
  "END_GAME",
  /** Host validates results and stats. */
  "VALIDATE_STATS",
  /** Debate timer is over, or the host skips it. */
  "END_DEBATE",
  /** Everyone has voted, or the voting timer is over. */
  "END_VOTING",
  /** Host clicks "Manche suivante". */
  "NEXT_ROUND",
  /** Host clicks "Terminer". */
  "FINISH",
  /** Host clicks "Rejouer avec les mêmes joueurs": back to the lobby, scores reset. */
  "REPLAY",
] as const;
export type GameEvent = (typeof GAME_EVENTS)[number];

/** Allowed transitions (REGLES.md §4). Any pair not listed is forbidden. */
const TRANSITIONS: Partial<Record<Phase, Partial<Record<GameEvent, Phase>>>> = {
  LOBBY: { START_GAME: "REVEAL" },
  REVEAL: { END_REVEAL: "PLAYING" },
  PLAYING: { END_GAME: "STATS" },
  STATS: { VALIDATE_STATS: "DEBATE" },
  DEBATE: { END_DEBATE: "VOTING" },
  VOTING: { END_VOTING: "SCORING" },
  SCORING: { NEXT_ROUND: "REVEAL", FINISH: "FINISHED" },
  FINISHED: { REPLAY: "LOBBY" },
};

export function initialRoundState(totalRounds: number): RoundState {
  return { phase: "LOBBY", round: 0, totalRounds };
}

function target(state: RoundState, event: GameEvent): Phase | undefined {
  if (event === "NEXT_ROUND" && state.round >= state.totalRounds)
    return undefined;
  return TRANSITIONS[state.phase]?.[event];
}

export function canTransition(state: RoundState, event: GameEvent): boolean {
  return target(state, event) !== undefined;
}

/** The only way to change phase. Throws InvalidTransitionError for a forbidden transition. */
export function nextPhase(state: RoundState, event: GameEvent): RoundState {
  const phase = target(state, event);
  if (!phase) throw new InvalidTransitionError(state.phase, event);
  const startsRound = event === "START_GAME" || event === "NEXT_ROUND";
  return {
    ...state,
    phase,
    round: event === "REPLAY" ? 0 : startsRound ? state.round + 1 : state.round,
  };
}
