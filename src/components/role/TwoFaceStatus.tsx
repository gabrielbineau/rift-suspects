import { modeAt, secondsUntilNextSwitch, type TwoFaceMode } from "@/lib/game";
import { formatClock } from "@/lib/format";
import { fr } from "@/lib/i18n/fr";

/** Current side of the Double-face, from the game clock (REGLES.md §3). */
export function TwoFaceStatus({
  startMode,
  elapsedSeconds,
  switchSeconds,
}: {
  startMode: TwoFaceMode;
  /** Switch interval set by the host. */
  switchSeconds: number;
  /** Null before "Top départ". */
  elapsedSeconds: number | null;
}) {
  const mode = modeAt(startMode, elapsedSeconds ?? 0, switchSeconds);
  return (
    <span
      data-testid="two-face-status"
      className={`mt-2 rounded-lg px-3 py-2 text-sm ${
        mode === "ally"
          ? "bg-emerald-500/15 text-emerald-100"
          : "bg-rose-500/15 text-rose-100"
      }`}
    >
      <span className="block text-lg font-semibold">
        {fr.playing.twoFaceNow(fr.twoFaceModes[mode])}
      </span>
      {elapsedSeconds === null
        ? fr.playing.twoFaceBeforeStart
        : fr.playing.twoFaceNext(
            formatClock(secondsUntilNextSwitch(elapsedSeconds, switchSeconds)),
          )}
    </span>
  );
}
