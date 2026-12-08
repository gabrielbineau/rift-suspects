"use client";

import { useEffect } from "react";
import { formatClock } from "@/lib/format";
import { useSound } from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";

/** Big shared countdown. Seconds come from `usePhaseTimer` (server end time). */
export function Timer({ seconds }: { seconds: number | null }) {
  const play = useSound();
  // Ticks on the last 5 seconds, then a short "over" sound.
  useEffect(() => {
    if (seconds === null || seconds > 5) return;
    play(seconds === 0 ? "end" : "tick");
  }, [seconds, play]);

  if (seconds === null) return null;
  const urgent = seconds <= 10;
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-sm tracking-wide text-ink-400 uppercase">
        {seconds > 0 ? fr.timer.left : fr.timer.over}
      </span>
      <span
        role="timer"
        data-testid="phase-timer"
        className={`font-mono text-5xl font-bold tabular-nums ${urgent ? "text-rose-300" : ""}`}
      >
        {formatClock(seconds)}
      </span>
    </div>
  );
}
