"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import {
  parseScoreBreakdown,
  ROLE_IDS,
  type RoleGuess,
  type RoundScore,
} from "@/lib/game";
import { createClient } from "@/lib/supabase/browser";

const roleSchema = z.enum(ROLE_IDS);

export interface RoundScores {
  roundId: string;
  scores: RoundScore[];
  guesses: RoleGuess[];
}

/**
 * Scores and votes of a round. RLS only returns them once the round is in
 * SCORING, so this reads them when `roundPhase` gets there.
 */
export function useRoundScores(
  roundId: string | null,
  roundPhase: string | null,
): RoundScores | null {
  const [data, setData] = useState<RoundScores | null>(null);
  const visible = roundPhase === "SCORING" || roundPhase === "FINISHED";

  useEffect(() => {
    if (!roundId || !visible) return;
    let active = true;
    const supabase = createClient();
    void Promise.all([
      supabase
        .from("round_scores")
        .select("player_id, role, points, breakdown")
        .eq("round_id", roundId),
      supabase
        .from("role_guesses")
        .select("voter_id, target_id, guessed_role")
        .eq("round_id", roundId),
    ]).then(([scores, guesses]) => {
      if (!active || !scores.data || !guesses.data) return;
      setData({
        roundId,
        scores: scores.data.flatMap((s) => {
          const role = roleSchema.safeParse(s.role);
          return role.success
            ? [
                {
                  playerId: s.player_id,
                  role: role.data,
                  points: s.points,
                  breakdown: parseScoreBreakdown(s.breakdown),
                },
              ]
            : [];
        }),
        guesses: guesses.data.flatMap((g) => {
          const role = roleSchema.safeParse(g.guessed_role);
          return role.success
            ? [
                {
                  voterId: g.voter_id,
                  targetId: g.target_id,
                  guessedRole: role.data,
                },
              ]
            : [];
        }),
      });
    });
    return () => {
      active = false;
    };
  }, [roundId, visible]);

  return data?.roundId === roundId ? data : null;
}
