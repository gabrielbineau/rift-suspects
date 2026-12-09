import { describe, expect, it } from "vitest";
import { DROID_ORDERS, ordersOfMode, pickOrder } from "../content/orders";
import { DROID_SCHEDULE_HORIZON_SECONDS } from "../droid";
import { DEFAULT_SETTINGS } from "../settings";
import { GAME_MODES } from "../types";
import { SECRET_WORDS, pickWord } from "../content/words";

describe("content bank (§9)", () => {
  it("has at least 40 Droïde orders with unique ids", () => {
    expect(DROID_ORDERS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(DROID_ORDERS.map((o) => o.id)).size).toBe(
      DROID_ORDERS.length,
    );
  });

  it("sorts the orders by difficulty, with every level represented", () => {
    for (const level of ["easy", "medium", "hard"] as const) {
      expect(DROID_ORDERS.some((o) => o.difficulty === level)).toBe(true);
    }
    expect(DROID_ORDERS.every((o) => o.text.trim().length > 0)).toBe(true);
  });

  it("does not repeat an order already sent, until the bank is exhausted", () => {
    const draft = ordersOfMode("draft");
    const sent = draft.slice(1).map((o) => o.id);
    expect(pickOrder(() => 0.7, "draft", sent)).toBe(draft[0]);
    const all = draft.map((o) => o.id);
    expect(draft).toContain(pickOrder(() => 0.3, "draft", all));
  });

  it("gives each order the modes it makes sense in (§2, §9)", () => {
    for (const order of DROID_ORDERS) {
      expect(order.modes.length).toBeGreaterThan(0);
      for (const mode of order.modes) expect(GAME_MODES).toContain(mode);
    }
    // Some orders are shared, some belong to one mode only.
    expect(DROID_ORDERS.some((o) => o.modes.length === 2)).toBe(true);
    for (const mode of GAME_MODES)
      expect(
        DROID_ORDERS.some((o) => o.modes.length === 1 && o.modes[0] === mode),
      ).toBe(true);
  });

  it("has at least 30 ARAM-only orders", () => {
    const aramOnly = DROID_ORDERS.filter(
      (o) => o.modes.length === 1 && o.modes[0] === "aram",
    );
    expect(aramOnly.length).toBeGreaterThanOrEqual(30);
  });

  it("has enough orders in each mode for an hour of game without repeat, at the default pace", () => {
    // Shortest default gap, plus the order at the top départ.
    const needed =
      Math.floor(
        DROID_SCHEDULE_HORIZON_SECONDS /
          (DEFAULT_SETTINGS.droidOrderMinMinutes * 60),
      ) + 1;
    for (const mode of GAME_MODES)
      expect(ordersOfMode(mode).length).toBeGreaterThanOrEqual(needed);
  });

  it("only picks orders of the chosen mode", () => {
    for (const mode of GAME_MODES)
      for (let i = 0; i < 20; i++)
        expect(pickOrder(() => i / 20, mode).modes).toContain(mode);
  });

  it("keeps Draft-only orders out of ARAM (no ward, no jungle, no dragon)", () => {
    for (const order of ordersOfMode("aram"))
      expect(order.text).not.toMatch(/balise|ward|jungle|dragon|baron|héraut/i);
  });

  it("has at least 60 unique secret words", () => {
    expect(SECRET_WORDS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(SECRET_WORDS).size).toBe(SECRET_WORDS.length);
  });

  it("picks a word from the bank", () => {
    expect(SECRET_WORDS).toContain(pickWord(() => 0.42));
  });
});
