"use client";

import { useEffect } from "react";
import { endTimedPhase } from "@/app/actions/round-end";
import { secondsLeft } from "@/lib/game";
import { useNow } from "./useNow";

/** Delay before asking the server again when it says the timer is not over yet. */
const RETRY_MS = 3000;

/**
 * Seconds left in a shared timed phase (DEBATE, VOTING). The end time comes
 * from `phase_ends_at`, stored by the server: the client only displays it.
 * When it reaches 0, this client tells the server, which checks the time
 * itself and moves the room on (several clients doing it is harmless).
 */
export function usePhaseTimer(
  roomCode: string,
  phaseEndsAt: string | null,
): number | null {
  const now = useNow(500);
  const endsAt = phaseEndsAt ? new Date(phaseEndsAt).getTime() : null;
  const left = secondsLeft(endsAt, now);
  const over = left === 0;

  useEffect(() => {
    if (!over) return;
    let stopped = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const tell = () => {
      void endTimedPhase(roomCode).then((result) => {
        // Our clock may be ahead of the server's: ask again a bit later.
        // Once the phase has changed, this component is gone and we stop.
        if (!stopped && !result.ok && result.code === "TOO_EARLY")
          timeout = setTimeout(tell, RETRY_MS);
      });
    };
    tell();
    return () => {
      stopped = true;
      clearTimeout(timeout);
    };
  }, [over, roomCode]);

  return left;
}
