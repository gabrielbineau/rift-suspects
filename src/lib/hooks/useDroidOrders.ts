"use client";

import { useScheduledSecrets } from "./useScheduledSecrets";

export interface DroidOrderRow {
  id: string;
  text: string;
  sent_at: string;
}

/**
 * Orders already sent to the signed-in Droid (RLS hides future ones and
 * other players' orders), read again when the next one is due.
 */
export function useDroidOrders(
  roundId: string | null,
  enabled: boolean,
  gameStartedAt: string | null,
): { orders: DroidOrderRow[]; loaded: boolean } {
  const { rows, loaded } = useScheduledSecrets<DroidOrderRow>(
    roundId && enabled ? `${roundId}:${gameStartedAt}` : null,
    async (supabase) => {
      const [{ data: orders }, { data: next }] = await Promise.all([
        supabase
          .from("droid_orders")
          .select("id, text, sent_at")
          .eq("round_id", roundId ?? "")
          .order("sent_at"),
        supabase.rpc("my_next_droid_order_at", { p_round_id: roundId ?? "" }),
      ]);
      // The generated type says string, but the function returns null when
      // no order is left.
      const nextAt: string | null = next ?? null;
      return { rows: orders ?? [], nextAt };
    },
  );
  return { orders: rows, loaded };
}
