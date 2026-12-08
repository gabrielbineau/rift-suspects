import { MANDATORY_ROLE } from "./roles";
import type { RoleGuess, RoleId } from "./types";

/** What the final screen needs from one round: real roles and votes. */
export interface GameRoundRecord {
  roles: readonly { playerId: string; role: RoleId }[];
  guesses: readonly RoleGuess[];
}

/** End-of-game awards (REGLES.md §8), in display order. */
export const AWARD_IDS = [
  /** Most correct votes over the game. */
  "detective",
  /** Highest share of teammates who did not vote « Impostor » against them while Impostor. */
  "stealthiestImpostor",
  /** Most « Impostor » votes received, whatever their real role. */
  "mostSuspected",
  /** Real role discovered the most often. */
  "openBook",
] as const;
export type AwardId = (typeof AWARD_IDS)[number];

export interface Award {
  id: AwardId;
  /** Every tied winner, in order of first appearance. */
  playerIds: string[];
  value: number;
  /** For a share (stealthiest Impostor): votes received while Impostor. */
  outOf?: number;
}

interface Counter {
  correctGuesses: number;
  impostorVotes: number;
  discovered: number;
  /** Votes received while Impostor, and those that were not « Impostor ». */
  receivedAsImpostor: number;
  fooledAsImpostor: number;
}

const emptyCounter = (): Counter => ({
  correctGuesses: 0,
  impostorVotes: 0,
  discovered: 0,
  receivedAsImpostor: 0,
  fooledAsImpostor: 0,
});

function countGame(rounds: readonly GameRoundRecord[]): Map<string, Counter> {
  const counters = new Map<string, Counter>();
  const counter = (id: string) => {
    let c = counters.get(id);
    if (!c) counters.set(id, (c = emptyCounter()));
    return c;
  };
  for (const round of rounds) {
    const roleOf = new Map(round.roles.map((r) => [r.playerId, r.role]));
    for (const { playerId } of round.roles) counter(playerId);
    for (const g of round.guesses) {
      const realRole = roleOf.get(g.targetId);
      // Votes about oneself or about / from a player without a role are ignored.
      if (!realRole || !roleOf.has(g.voterId) || g.voterId === g.targetId)
        continue;
      const voter = counter(g.voterId);
      const target = counter(g.targetId);
      const correct = g.guessedRole === realRole;
      const saysImpostor = g.guessedRole === MANDATORY_ROLE;
      if (correct) {
        voter.correctGuesses++;
        target.discovered++;
      }
      if (saysImpostor) target.impostorVotes++;
      if (realRole === MANDATORY_ROLE) {
        target.receivedAsImpostor++;
        if (!saysImpostor) target.fooledAsImpostor++;
      }
    }
  }
  return counters;
}

/** The players with the highest positive value; undefined if nobody has one. */
function mostOf(
  id: AwardId,
  counters: Map<string, Counter>,
  value: (c: Counter) => number,
): Award | undefined {
  const best = Math.max(0, ...[...counters.values()].map(value));
  if (best === 0) return undefined;
  const playerIds = [...counters]
    .filter(([, c]) => value(c) === best)
    .map(([playerId]) => playerId);
  return { id, playerIds, value: best };
}

/** Highest share of teammates fooled, then most teammates fooled. */
function stealthiestImpostor(
  counters: Map<string, Counter>,
): Award | undefined {
  const candidates = [...counters].filter(
    ([, c]) => c.fooledAsImpostor > 0 && c.receivedAsImpostor > 0,
  );
  if (candidates.length === 0) return undefined;
  // a/b > c/d  ⇔  a·d > c·b: no floating point.
  const compare = (a: Counter, b: Counter) =>
    a.fooledAsImpostor * b.receivedAsImpostor -
      b.fooledAsImpostor * a.receivedAsImpostor ||
    a.fooledAsImpostor - b.fooledAsImpostor;
  const best = candidates.reduce((top, entry) =>
    compare(entry[1], top[1]) > 0 ? entry : top,
  )[1];
  return {
    id: "stealthiestImpostor",
    playerIds: candidates
      .filter(([, c]) => compare(c, best) === 0)
      .map(([playerId]) => playerId),
    value: best.fooledAsImpostor,
    outOf: best.receivedAsImpostor,
  };
}

/**
 * Fun awards of the final screen, computed over every round of the game
 * (REGLES.md §8). A missing ballot counts for nothing. An award nobody
 * qualifies for is left out; tied players all get it.
 */
export function gameAwards(rounds: readonly GameRoundRecord[]): Award[] {
  const counters = countGame(rounds);
  const awards: Record<AwardId, Award | undefined> = {
    detective: mostOf("detective", counters, (c) => c.correctGuesses),
    stealthiestImpostor: stealthiestImpostor(counters),
    mostSuspected: mostOf("mostSuspected", counters, (c) => c.impostorVotes),
    openBook: mostOf("openBook", counters, (c) => c.discovered),
  };
  return AWARD_IDS.flatMap((id) => {
    const award = awards[id];
    return award ? [award] : [];
  });
}
