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
