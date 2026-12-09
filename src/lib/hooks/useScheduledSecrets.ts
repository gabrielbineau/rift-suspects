"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

type Supabase = ReturnType<typeof createClient>;

/** Never wait less than this before checking again (client clock may be off). */
const MIN_DELAY_MS = 2_000;
/** Small margin so the server clock has passed `sent_at` when we read. */
const MARGIN_MS = 500;

export interface ScheduledSecrets<T> {
  rows: T[];
  loaded: boolean;
  /** Reads again now (e.g. after the player changed a row). */
  reload: () => void;
}

/**
 * Secret rows sent to the signed-in player over time (Droïde orders, Bavard
 * words). RLS hides future rows and other players' rows. `load` returns the
 * rows already sent and when the next one is due: the hook reads again at
 * that moment, so there is no polling. `key` changes reset the rows.
 */
export function useScheduledSecrets<T>(
  key: string | null,
  load: (supabase: Supabase) => Promise<{ rows: T[]; nextAt: string | null }>,
): ScheduledSecrets<T> {
  const [state, setState] = useState<{ key: string; rows: T[] } | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!key) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const supabase = createClient();

    const read = async () => {
      const { rows, nextAt } = await load(supabase);
      if (!active) return;
      setState({ key, rows });
      if (nextAt) {
        const delay = new Date(nextAt).getTime() - Date.now() + MARGIN_MS;
        timer = setTimeout(() => void read(), Math.max(MIN_DELAY_MS, delay));
      }
    };
    void read();
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // `load` is rebuilt on each render: `key` holds everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const current = state?.key === key ? state : null;
  return { rows: current?.rows ?? [], loaded: current !== null, reload };
}
