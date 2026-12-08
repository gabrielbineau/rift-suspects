"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { ROLE_IDS, type RoleGuess, type RoleId } from "@/lib/game";
import { createClient } from "@/lib/supabase/browser";

const roleSchema = z.enum(ROLE_IDS);

export interface HistoryRound {
  number: number;
  scores: { playerId: string; role: RoleId; points: number }[];
  guesses: RoleGuess[];
}

export type GameHistory =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; rounds: HistoryRound[] };

/**
 * Every round of the finished game, with real roles, votes and points. RLS
 * only returns scores and votes of rounds that reached SCORING, which every
 * round of a FINISHED game has. Read once: nothing changes after the end.
 */
export function useGameHistory(roomId: string): GameHistory {
  const [state, setState] = useState<{
    roomId: string;
    history: GameHistory;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    const done = (history: GameHistory) => {
      if (active) setState({ roomId, history });
    };
    void (async () => {
      const { data: rounds, error } = await supabase
        .from("rounds")
        .select("id, number")
        .eq("room_id", roomId)
        .order("number");
      if (error) return done({ status: "error" });
      const ids = rounds.map((r) => r.id);
      const [scores, guesses] = await Promise.all([
        supabase
          .from("round_scores")
          .select("round_id, player_id, role, points")
          .in("round_id", ids),
        supabase
          .from("role_guesses")
          .select("round_id, voter_id, target_id, guessed_role")
          .in("round_id", ids),
      ]);
      if (scores.error || guesses.error) return done({ status: "error" });
      done({
        status: "ready",
        rounds: rounds.map((round) => ({
          number: round.number,
          scores: scores.data.flatMap((s) => {
            const role = roleSchema.safeParse(s.role);
            return s.round_id === round.id && role.success
              ? [{ playerId: s.player_id, role: role.data, points: s.points }]
              : [];
          }),
          guesses: guesses.data.flatMap((g) => {
            const role = roleSchema.safeParse(g.guessed_role);
            return g.round_id === round.id && role.success
              ? [
                  {
                    voterId: g.voter_id,
                    targetId: g.target_id,
                    guessedRole: role.data,
                  },
                ]
              : [];
          }),
        })),
      });
    })();
    return () => {
      active = false;
    };
  }, [roomId]);

  return state?.roomId === roomId ? state.history : { status: "loading" };
}
