/**
 * Shared timers (DEBATE, VOTING) end at `phase_ends_at`, stored by the server
 * (REGLES.md §4). Times are epoch milliseconds.
 */

/** Whole seconds left before `endsAt`, rounded up; null for a phase without timer. */
export function secondsLeft(endsAt: number | null, now: number): number | null {
  if (endsAt === null) return null;
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

/** Whether the timed phase is over, with a tolerance for clocks slightly ahead. */
export function isPhaseOver(
  endsAt: number | null,
  now: number,
  toleranceMs = 0,
): boolean {
  return endsAt !== null && now + toleranceMs >= endsAt;
}
