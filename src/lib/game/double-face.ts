import type { RoomSettings, TwoFaceMode } from "./types";

/**
 * The Double-face switches sides every `switchSeconds` of game time, set by
 * the host (7 minutes by default, REGLES.md §3).
 */
export function twoFaceSwitchSeconds(
  settings: Pick<RoomSettings, "twoFaceSwitchMinutes">,
): number {
  return settings.twoFaceSwitchMinutes * 60;
}

/** Number of switches that happened after `elapsedSeconds` of game. */
export function switchCount(
  elapsedSeconds: number,
  switchSeconds: number,
): number {
  return Math.floor(Math.max(0, elapsedSeconds) / switchSeconds);
}

function flip(mode: TwoFaceMode): TwoFaceMode {
  return mode === "ally" ? "impostor" : "ally";
}

/** Current mode of the Double-face, `elapsedSeconds` after the game started. */
export function modeAt(
  startMode: TwoFaceMode,
  elapsedSeconds: number,
  switchSeconds: number,
): TwoFaceMode {
  return switchCount(elapsedSeconds, switchSeconds) % 2 === 0
    ? startMode
    : flip(startMode);
}

/** Mode the Double-face is judged on: its mode when the game ends (REGLES.md §5). */
export function finalMode(
  startMode: TwoFaceMode,
  durationSeconds: number,
  switchSeconds: number,
): TwoFaceMode {
  return modeAt(startMode, durationSeconds, switchSeconds);
}

/** Seconds until the next switch, for the in-game countdown. */
export function secondsUntilNextSwitch(
  elapsedSeconds: number,
  switchSeconds: number,
): number {
  if (elapsedSeconds < 0) return switchSeconds - elapsedSeconds;
  return switchSeconds - (elapsedSeconds % switchSeconds);
}
