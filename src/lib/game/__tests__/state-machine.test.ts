import { describe, expect, it } from "vitest";
import { InvalidTransitionError } from "../errors";
import {
  GAME_EVENTS,
  canTransition,
  initialRoundState,
  nextPhase,
  type GameEvent,
} from "../state-machine";
import type { RoundState } from "../types";

const at = (
  phase: RoundState["phase"],
  round = 1,
  totalRounds = 3,
): RoundState => ({
  phase,
  round,
  totalRounds,
});

describe("state machine (§4)", () => {
  it("starts in the lobby, before round 1", () => {
    expect(initialRoundState(3)).toEqual({
      phase: "LOBBY",
      round: 0,
      totalRounds: 3,
    });
  });

  it("runs LOBBY → REVEAL → PLAYING → STATS → DEBATE → VOTING → SCORING", () => {
    const events: GameEvent[] = [
      "START_GAME",
      "END_REVEAL",
      "END_GAME",
      "VALIDATE_STATS",
      "END_DEBATE",
      "END_VOTING",
    ];
    let state = initialRoundState(3);
    const phases = [state.phase];
    for (const event of events) {
      state = nextPhase(state, event);
      phases.push(state.phase);
    }
    expect(phases).toEqual([
      "LOBBY",
      "REVEAL",
      "PLAYING",
      "STATS",
      "DEBATE",
      "VOTING",
      "SCORING",
    ]);
    expect(state.round).toBe(1);
  });

  it("goes from SCORING to the REVEAL of the next round", () => {
    expect(nextPhase(at("SCORING", 1, 3), "NEXT_ROUND")).toEqual(
      at("REVEAL", 2, 3),
    );
  });

  it("refuses a next round after the last one", () => {
    expect(() => nextPhase(at("SCORING", 3, 3), "NEXT_ROUND")).toThrow(
      InvalidTransitionError,
    );
  });

  it("lets the host end the game from SCORING, even before the last round", () => {
    expect(nextPhase(at("SCORING", 3, 3), "FINISH").phase).toBe("FINISHED");
    expect(nextPhase(at("SCORING", 1, 3), "FINISH").phase).toBe("FINISHED");
  });

  it("goes back to the lobby from FINISHED to replay, before round 1 again", () => {
    expect(nextPhase(at("FINISHED", 3, 3), "REPLAY")).toEqual(
      at("LOBBY", 0, 3),
    );
    expect(nextPhase(at("FINISHED", 1, 3), "REPLAY")).toEqual(
      at("LOBBY", 0, 3),
    );
  });

  it("does not mutate the given state", () => {
    const state = at("LOBBY", 0);
    nextPhase(state, "START_GAME");
    expect(state).toEqual(at("LOBBY", 0));
  });

  it("throws a typed error for every forbidden transition", () => {
    const allowed: Record<RoundState["phase"], GameEvent[]> = {
      LOBBY: ["START_GAME"],
      REVEAL: ["END_REVEAL"],
      PLAYING: ["END_GAME"],
      STATS: ["VALIDATE_STATS"],
      DEBATE: ["END_DEBATE"],
      VOTING: ["END_VOTING"],
      SCORING: ["NEXT_ROUND", "FINISH"],
      FINISHED: ["REPLAY"],
    };
    for (const [phase, events] of Object.entries(allowed)) {
      for (const event of GAME_EVENTS) {
        const state = at(
          phase as RoundState["phase"],
          phase === "LOBBY" ? 0 : 1,
        );
        if (events.includes(event)) {
          expect(canTransition(state, event)).toBe(true);
          continue;
        }
        expect(canTransition(state, event)).toBe(false);
        let error: unknown;
        try {
          nextPhase(state, event);
        } catch (e) {
          error = e;
        }
        expect(error).toBeInstanceOf(InvalidTransitionError);
        expect(error).toMatchObject({
          from: phase,
          event,
          code: "INVALID_TRANSITION",
        });
      }
    }
  });
});
