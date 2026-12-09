"use client";

import { useScheduledSecrets } from "./useScheduledSecrets";

export interface ChatterboxWordRow {
  id: string;
  word: string;
  sent_at: string;
  said: boolean;
}

/**
 * Words already sent to the signed-in Bavard (RLS hides future ones and
 * other players' words), read again when the next one is due.
 */
export function useChatterboxWords(
  roundId: string | null,
  enabled: boolean,
  gameStartedAt: string | null,
): { words: ChatterboxWordRow[]; loaded: boolean; reload: () => void } {
  const { rows, loaded, reload } = useScheduledSecrets<ChatterboxWordRow>(
    roundId && enabled ? `${roundId}:${gameStartedAt}` : null,
    async (supabase) => {
      const [{ data: words }, { data: next }] = await Promise.all([
        supabase
          .from("chatterbox_words")
          .select("id, word, sent_at, said")
          .eq("round_id", roundId ?? "")
          .order("sent_at"),
        supabase.rpc("my_next_chatterbox_word_at", {
          p_round_id: roundId ?? "",
        }),
      ]);
      // Null when no word is left, whatever the generated type says.
      const nextAt: string | null = next ?? null;
      return { rows: words ?? [], nextAt };
    },
  );
  return { words: rows, loaded, reload };
}
