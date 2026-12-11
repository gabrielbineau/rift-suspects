import { moodAt, moodSwitchCount, type BipolarMood } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

/**
 * Current mood of the Bipolaire, from the game clock (REGLES.md §3). No
 * countdown: the switches come at random, the alert is the surprise.
 */
export function BipolarStatus({
  startMood,
  switchAtSeconds,
  elapsedSeconds,
}: {
  startMood: BipolarMood;
  switchAtSeconds: readonly number[];
  /** Null before "Top départ". */
  elapsedSeconds: number | null;
}) {
  const mood = moodAt(startMood, switchAtSeconds, elapsedSeconds);
  return (
    <span
      data-testid="bipolar-status"
      className={`mt-2 rounded-lg px-3 py-2 text-sm ${
        mood === "goodVibes"
          ? "bg-emerald-500/15 text-emerald-100"
          : "bg-rose-500/15 text-rose-100"
      }`}
    >
      <span className="block text-lg font-semibold">
        {fr.playing.bipolarNow(fr.bipolarMoods[mood])}
      </span>
      {elapsedSeconds === null
        ? fr.playing.twoFaceBeforeStart
        : fr.playing.bipolarSwitches(
            moodSwitchCount(switchAtSeconds, elapsedSeconds),
          )}
    </span>
  );
}
