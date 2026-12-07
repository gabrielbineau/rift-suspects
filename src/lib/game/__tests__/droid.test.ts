import { describe, expect, it } from "vitest";
import { DROID_ORDERS } from "../content/orders";
import {
  DROID_ORDER_MAX_GAP_SECONDS,
  DROID_ORDER_MIN_GAP_SECONDS,
  DROID_SCHEDULE_HORIZON_SECONDS,
  scheduleDroidOrders,
} from "../droid";
import type { Rng } from "../random";

const constant =
  (value: number): Rng =>
  () =>
    value;

function seeded(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

describe("Droïde orders schedule (§4: 1 order every 4 to 7 min)", () => {
  it("uses gaps of 4 to 7 minutes", () => {
    expect(DROID_ORDER_MIN_GAP_SECONDS).toBe(240);
    expect(DROID_ORDER_MAX_GAP_SECONDS).toBe(420);
  });

  it("sends the first order 4 to 7 minutes after the start, never at 0:00", () => {
    for (const seed of [1, 2, 3, 42, 1000]) {
      const [first] = scheduleDroidOrders(seeded(seed));
      expect(first?.atSeconds).toBeGreaterThanOrEqual(240);
      expect(first?.atSeconds).toBeLessThanOrEqual(420);
    }
  });

  it("keeps every gap between 4 and 7 minutes", () => {
    for (const seed of [7, 8, 9]) {
      const schedule = scheduleDroidOrders(seeded(seed));
      let previous = 0;
      for (const order of schedule) {
        const gap = order.atSeconds - previous;
        expect(gap).toBeGreaterThanOrEqual(240);
        expect(gap).toBeLessThanOrEqual(420);
        previous = order.atSeconds;
      }
    }
  });

  it("gives the shortest gap when rng returns 0 and the longest near 1", () => {
    expect(scheduleDroidOrders(constant(0))[0]?.atSeconds).toBe(240);
    expect(scheduleDroidOrders(constant(0.999_999))[0]?.atSeconds).toBe(420);
  });

  it("covers the whole horizon (1 hour by default) and stops there", () => {
    const fast = scheduleDroidOrders(constant(0));
    expect(fast).toHaveLength(Math.floor(DROID_SCHEDULE_HORIZON_SECONDS / 240));
    expect(fast.at(-1)?.atSeconds).toBeLessThanOrEqual(
      DROID_SCHEDULE_HORIZON_SECONDS,
    );
    const slow = scheduleDroidOrders(constant(0.999_999));
    expect(slow).toHaveLength(Math.floor(DROID_SCHEDULE_HORIZON_SECONDS / 420));
  });

  it("accepts a custom horizon", () => {
    expect(scheduleDroidOrders(constant(0), 239)).toEqual([]);
    expect(scheduleDroidOrders(constant(0), 480)).toHaveLength(2);
  });

  it("never sends the same order twice in a round", () => {
    const schedule = scheduleDroidOrders(seeded(5));
    const ids = schedule.map((o) => o.orderId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("sends orders from the content bank with their text", () => {
    for (const order of scheduleDroidOrders(seeded(11))) {
      const source = DROID_ORDERS.find((o) => o.id === order.orderId);
      expect(source?.text).toBe(order.text);
    }
  });

  it("is deterministic for a given rng", () => {
    expect(scheduleDroidOrders(seeded(3))).toEqual(
      scheduleDroidOrders(seeded(3)),
    );
  });
});
