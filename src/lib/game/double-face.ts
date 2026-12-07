import type { TwoFaceMode } from "./types";

/** The Double-face switches sides every 7 minutes of game time (REGLES.md §3). */
export const TWO_FACE_SWITCH_SECONDS = 7 * 60;

/** Number of switches that happened after `elapsedSeconds` of game. */
export function switchCount(elapsedSeconds: number): number {
  return Math.floor(Math.max(0, elapsedSeconds) / TWO_FACE_SWITCH_SECONDS);
}

function flip(mode: TwoFaceMode): TwoFaceMode {
  return mode === "ally" ? "impostor" : "ally";
}

/** Current mode of the Double-face, `elapsedSeconds` after the game started. */
export function modeAt(
  startMode: TwoFaceMode,
  elapsedSeconds: number,
): TwoFaceMode {
  return switchCount(elapsedSeconds) % 2 === 0 ? startMode : flip(startMode);
}

/** Mode the Double-face is judged on: its mode when the game ends (REGLES.md §5). */
export function finalMode(
  startMode: TwoFaceMode,
  durationSeconds: number,
): TwoFaceMode {
  return modeAt(startMode, durationSeconds);
}

/** Seconds until the next switch, for the in-game countdown. */
export function secondsUntilNextSwitch(elapsedSeconds: number): number {
  if (elapsedSeconds < 0) return TWO_FACE_SWITCH_SECONDS - elapsedSeconds;
  return TWO_FACE_SWITCH_SECONDS - (elapsedSeconds % TWO_FACE_SWITCH_SECONDS);
}
