/**
 * Sorts entries by score, highest first. Tied entries share a rank and the
 * next rank is skipped (1, 1, 3). Ties keep their input order.
 */
export function rankByScore<T extends { score: number }>(
  entries: readonly T[],
): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  return sorted.map((entry) => ({
    ...entry,
    rank: sorted.findIndex((e) => e.score === entry.score) + 1,
  }));
}

/** Last rank shown on the podium of the final screen. */
export const PODIUM_RANKS = 3;

/** Entries of a ranking that stand on the podium (ranks 1 to 3, ties included). */
export function podium<T extends { rank: number }>(ranked: readonly T[]): T[] {
  return ranked.filter((entry) => entry.rank <= PODIUM_RANKS);
}
