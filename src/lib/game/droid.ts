import { pickOrder } from "./content/orders";
import { randomInt, type Rng } from "./random";

/** The Droïde receives 1 order every 4 to 7 minutes of game time (REGLES.md §4). */
export const DROID_ORDER_MIN_GAP_SECONDS = 4 * 60;
export const DROID_ORDER_MAX_GAP_SECONDS = 7 * 60;
/** Orders are planned for the first hour of game: longer games are rare. */
export const DROID_SCHEDULE_HORIZON_SECONDS = 60 * 60;

export interface ScheduledOrder {
  orderId: string;
  text: string;
  /** Seconds after "Top départ" when the order is shown to the Droïde. */
  atSeconds: number;
}

/**
 * Plans the orders of one Droïde for a round: a random gap of 4 to 7 minutes
 * before each order (the first one included), no order repeated.
 */
export function scheduleDroidOrders(
  rng: Rng,
  horizonSeconds: number = DROID_SCHEDULE_HORIZON_SECONDS,
): ScheduledOrder[] {
  const span = DROID_ORDER_MAX_GAP_SECONDS - DROID_ORDER_MIN_GAP_SECONDS + 1;
  const schedule: ScheduledOrder[] = [];
  let at = 0;
  for (;;) {
    at += DROID_ORDER_MIN_GAP_SECONDS + randomInt(rng, span);
    if (at > horizonSeconds) return schedule;
    const order = pickOrder(
      rng,
      schedule.map((o) => o.orderId),
    );
    schedule.push({ orderId: order.id, text: order.text, atSeconds: at });
  }
}
