import { formatClock } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";

/** Big shared countdown. Seconds come from `usePhaseTimer` (server end time). */
export function Timer({ seconds }: { seconds: number | null }) {
  if (seconds === null) return null;
  const urgent = seconds <= 10;
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-sm tracking-wide text-zinc-400 uppercase">
        {seconds > 0 ? fr.timer.left : fr.timer.over}
      </span>
      <span
        data-testid="phase-timer"
        className={`font-mono text-5xl font-bold tabular-nums ${urgent ? "text-rose-300" : ""}`}
      >
        {formatClock(seconds)}
      </span>
    </div>
  );
}
