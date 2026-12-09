import { ordersOfMode, pickOrder } from "./content/orders";
import { randomInt, type Rng } from "./random";
import type { GameMode, RoomSettings } from "./types";

/** Orders are planned for the first hour of game: longer games are rare. */
export const DROID_SCHEDULE_HORIZON_SECONDS = 60 * 60;

/** Gap between two orders, set by the host (4 to 7 minutes by default). */
export interface DroidTiming {
  minGapSeconds: number;
  maxGapSeconds: number;
}

export function droidTimingFromSettings(
  settings: Pick<RoomSettings, "droidOrderMinMinutes" | "droidOrderMaxMinutes">,
): DroidTiming {
  return {
    minGapSeconds: settings.droidOrderMinMinutes * 60,
    maxGapSeconds: settings.droidOrderMaxMinutes * 60,
  };
}

export interface ScheduledOrder {
  orderId: string;
  text: string;
  /** Seconds after "Top départ" when the order is shown to the Droïde. */
  atSeconds: number;
}

/**
 * Plans the orders of one Droïde for a round (REGLES.md §4): the first one at
 * the top départ (0:00), then a random gap between the minimum and the
 * maximum before each next one. Only orders of the game mode (Draft or ARAM)
 * are sent. No order is repeated: planning stops early if the bank runs out.
 */
export function scheduleDroidOrders(
  rng: Rng,
  timing: DroidTiming,
  mode: GameMode,
  horizonSeconds: number = DROID_SCHEDULE_HORIZON_SECONDS,
): ScheduledOrder[] {
  const span = timing.maxGapSeconds - timing.minGapSeconds + 1;
  const bankSize = ordersOfMode(mode).length;
  const schedule: ScheduledOrder[] = [];
  let at = 0;
  while (at <= horizonSeconds && schedule.length < bankSize) {
    const order = pickOrder(
      rng,
      mode,
      schedule.map((o) => o.orderId),
    );
    schedule.push({ orderId: order.id, text: order.text, atSeconds: at });
    at += timing.minGapSeconds + randomInt(rng, span);
  }
  return schedule;
}
