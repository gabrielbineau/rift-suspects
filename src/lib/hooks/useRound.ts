"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import type { Tables } from "@/lib/supabase/database.types";

export type RoundRow = Tables<"rounds">;
export type ProgressRow = Tables<"round_progress">;

export interface RoundData {
  round: RoundRow;
  /** Who has finished a step (seen their role…), never what they saw. */
  progress: ProgressRow[];
}

/**
 * Live public state of the room's current round: the round row (phase end,
 * game start) and the progress of its players, kept up to date with Realtime.
 */
export function useRound(
  roomId: string,
  roundNumber: number,
): RoundData | null {
  const [data, setData] = useState<RoundData | null>(null);

  const load = useCallback(async (): Promise<RoundData | null> => {
    const supabase = createClient();
    const { data: round } = await supabase
      .from("rounds")
      .select("*")
      .eq("room_id", roomId)
      .eq("number", roundNumber)
      .maybeSingle();
    if (!round) return null;
    const { data: progress } = await supabase
      .from("round_progress")
      .select("*")
      .eq("round_id", round.id);
    return { round, progress: progress ?? [] };
  }, [roomId, roundNumber]);

  useEffect(() => {
    let active = true;
    // Only the latest read may win: an older, slower answer must not
    // overwrite a newer one.
    let latest = 0;
    const refresh = () => {
      const request = ++latest;
      void load().then((next) => {
        if (active && request === latest) setData(next);
      });
    };
    refresh();

    const supabase = createClient();
    const channel = supabase
      .channel(`round:${roomId}:${roundNumber}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rounds",
          filter: `room_id=eq.${roomId}`,
        },
        refresh,
      )
      // round_progress has no room column: reload on any insert we can see
      // (RLS only delivers rows of rooms we belong to).
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "round_progress" },
        refresh,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roomId, roundNumber, load]);

  return data?.round.number === roundNumber ? data : null;
}
