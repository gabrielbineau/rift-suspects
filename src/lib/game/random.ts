/** Source of randomness injected into the engine: returns a float in [0, 1). */
export type Rng = () => number;

/** Integer in [0, maxExclusive). Clamped so a faulty rng returning 1 stays in range. */
export function randomInt(rng: Rng, maxExclusive: number): number {
  return Math.min(Math.floor(rng() * maxExclusive), maxExclusive - 1);
}

export function pickOne<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new RangeError("pickOne: empty list");
  return items[randomInt(rng, items.length)] as T;
}

/** Fisher–Yates shuffle. Returns a new array. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}
