"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export interface DroidOrderRow {
  id: string;
  text: string;
  sent_at: string;
}

/** Never wait less than this before checking again (client clock may be off). */
const MIN_DELAY_MS = 2_000;
/** Small margin so the server clock has passed `sent_at` when we read. */
const MARGIN_MS = 500;

/**
 * Orders already sent to the signed-in Droid (RLS hides future ones and
 * other players' orders). The server tells when the next one is due, and the
 * hook reads again at that moment: no polling.
 */
export function useDroidOrders(
  roundId: string | null,
  enabled: boolean,
  gameStartedAt: string | null,
): { orders: DroidOrderRow[]; loaded: boolean } {
  const [state, setState] = useState<{
    key: string;
    orders: DroidOrderRow[];
  } | null>(null);
  const key = `${roundId}:${gameStartedAt}`;

  useEffect(() => {
    if (!roundId || !enabled) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const supabase = createClient();

    const load = async () => {
      const [{ data: orders }, { data: next }] = await Promise.all([
        supabase
          .from("droid_orders")
          .select("id, text, sent_at")
          .eq("round_id", roundId)
          .order("sent_at"),
        supabase.rpc("my_next_droid_order_at", { p_round_id: roundId }),
      ]);
      if (!active) return;
      setState({ key: `${roundId}:${gameStartedAt}`, orders: orders ?? [] });
      // The generated type says string, but the function returns null when
      // no order is left.
      const nextAt: string | null = next ?? null;
      if (nextAt) {
        const delay = new Date(nextAt).getTime() - Date.now() + MARGIN_MS;
        timer = setTimeout(() => void load(), Math.max(MIN_DELAY_MS, delay));
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [roundId, enabled, gameStartedAt]);

  const current = state?.key === key ? state : null;
  return { orders: current?.orders ?? [], loaded: current !== null };
}
