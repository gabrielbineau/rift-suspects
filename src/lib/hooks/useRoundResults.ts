"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import type { Tables } from "@/lib/supabase/database.types";

export type TeamResultRow = Tables<"round_teams">;
export type StatsRow = Tables<"player_stats">;

export interface RoundResults {
  roundId: string;
  teams: TeamResultRow[];
  stats: StatsRow[];
}

/**
 * Live end-of-game data of a round: each team's result and every player's
 * stats. Both are public within the room (they come from LoL's end screen).
 */
export function useRoundResults(roundId: string | null): RoundResults | null {
  const [data, setData] = useState<RoundResults | null>(null);

  useEffect(() => {
    if (!roundId) return;
    let active = true;
    let latest = 0;
    const supabase = createClient();
    const refresh = () => {
      const request = ++latest;
      void Promise.all([
        supabase.from("round_teams").select("*").eq("round_id", roundId),
        supabase.from("player_stats").select("*").eq("round_id", roundId),
      ]).then(([teams, stats]) => {
        if (!active || request !== latest) return;
        setData({
          roundId,
          teams: teams.data ?? [],
          stats: stats.data ?? [],
        });
      });
    };
    refresh();

    const filter = `round_id=eq.${roundId}`;
    const channel = supabase
      .channel(`round-results:${roundId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "round_teams", filter },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "player_stats", filter },
        refresh,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roundId]);

  return data?.roundId === roundId ? data : null;
}
