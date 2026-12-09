import { describe, expect, it } from "vitest";
import { DROID_ORDERS, ordersOfMode } from "../content/orders";
import {
  DROID_SCHEDULE_HORIZON_SECONDS,
  droidTimingFromSettings,
  scheduleDroidOrders,
  type DroidTiming,
} from "../droid";
import type { Rng } from "../random";
import { DEFAULT_SETTINGS, parseSettings } from "../settings";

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

/** Default timing: a new order every 4 to 7 minutes (REGLES.md §4). */
const DEFAULT: DroidTiming = droidTimingFromSettings(DEFAULT_SETTINGS);

describe("Droïde orders schedule (§4)", () => {
  it("reads its gaps from the settings: 4 to 7 minutes by default", () => {
    expect(DEFAULT).toEqual({ minGapSeconds: 240, maxGapSeconds: 420 });
    expect(
      droidTimingFromSettings(
        parseSettings({ droidOrderMinMinutes: 2, droidOrderMaxMinutes: 3 }),
      ),
    ).toEqual({ minGapSeconds: 120, maxGapSeconds: 180 });
  });

  it("sends the first order at the top départ (0:00)", () => {
    for (const seed of [1, 2, 3, 42, 1000]) {
      const [first] = scheduleDroidOrders(seeded(seed), DEFAULT, "draft");
      expect(first?.atSeconds).toBe(0);
    }
  });

  it("keeps every gap after the first order between the minimum and the maximum", () => {
    for (const seed of [7, 8, 9]) {
      const schedule = scheduleDroidOrders(seeded(seed), DEFAULT, "draft");
      for (let i = 1; i < schedule.length; i++) {
        const gap = schedule[i]!.atSeconds - schedule[i - 1]!.atSeconds;
        expect(gap).toBeGreaterThanOrEqual(240);
        expect(gap).toBeLessThanOrEqual(420);
      }
    }
  });

  it("gives the shortest gap when rng returns 0 and the longest near 1", () => {
    expect(
      scheduleDroidOrders(constant(0), DEFAULT, "draft")[1]?.atSeconds,
    ).toBe(240);
    expect(
      scheduleDroidOrders(constant(0.999_999), DEFAULT, "draft")[1]?.atSeconds,
    ).toBe(420);
  });

  it("uses a fixed gap when the minimum equals the maximum", () => {
    const schedule = scheduleDroidOrders(
      seeded(4),
      {
        minGapSeconds: 300,
        maxGapSeconds: 300,
      },
      "draft",
    );
    expect(schedule.slice(0, 4).map((o) => o.atSeconds)).toEqual([
      0, 300, 600, 900,
    ]);
  });

  it("covers the whole horizon (1 hour by default) and stops there", () => {
    const fast = scheduleDroidOrders(constant(0), DEFAULT, "draft");
    expect(fast).toHaveLength(
      Math.floor(DROID_SCHEDULE_HORIZON_SECONDS / 240) + 1,
    );
    expect(fast.at(-1)?.atSeconds).toBeLessThanOrEqual(
      DROID_SCHEDULE_HORIZON_SECONDS,
    );
    const slow = scheduleDroidOrders(constant(0.999_999), DEFAULT, "draft");
    expect(slow).toHaveLength(
      Math.floor(DROID_SCHEDULE_HORIZON_SECONDS / 420) + 1,
    );
  });

  it("accepts a custom horizon", () => {
    expect(
      scheduleDroidOrders(constant(0), DEFAULT, "draft", 239),
    ).toHaveLength(1);
    expect(
      scheduleDroidOrders(constant(0), DEFAULT, "draft", 480),
    ).toHaveLength(3);
  });

  it("never sends the same order twice, and stops when the bank runs out", () => {
    const schedule = scheduleDroidOrders(seeded(5), DEFAULT, "draft");
    const ids = schedule.map((o) => o.orderId);
    expect(new Set(ids).size).toBe(ids.length);

    // Every minute for an hour needs 61 orders: more than the bank holds.
    const everyMinute = scheduleDroidOrders(
      seeded(6),
      {
        minGapSeconds: 60,
        maxGapSeconds: 60,
      },
      "draft",
    );
    const everyMinuteIds = everyMinute.map((o) => o.orderId);
    expect(everyMinute.length).toBe(Math.min(61, ordersOfMode("draft").length));
    expect(new Set(everyMinuteIds).size).toBe(everyMinuteIds.length);
  });

  it("sends orders from the content bank with their text", () => {
    for (const order of scheduleDroidOrders(seeded(11), DEFAULT, "draft")) {
      const source = DROID_ORDERS.find((o) => o.id === order.orderId);
      expect(source?.text).toBe(order.text);
    }
  });

  it("only sends orders of the chosen mode", () => {
    for (const mode of ["draft", "aram"] as const)
      for (const order of scheduleDroidOrders(seeded(12), DEFAULT, mode))
        expect(
          DROID_ORDERS.find((o) => o.id === order.orderId)?.modes,
        ).toContain(mode);
  });

  it("is deterministic for a given rng", () => {
    expect(scheduleDroidOrders(seeded(3), DEFAULT, "draft")).toEqual(
      scheduleDroidOrders(seeded(3), DEFAULT, "draft"),
    );
  });
});
