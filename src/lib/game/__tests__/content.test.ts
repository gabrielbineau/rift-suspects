import { describe, expect, it } from "vitest";
import { DROID_ORDERS, pickOrder } from "../content/orders";
import { SECRET_WORDS, pickWord } from "../content/words";

describe("content bank (§8)", () => {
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
    const sent = DROID_ORDERS.slice(1).map((o) => o.id);
    expect(pickOrder(() => 0.7, sent)).toBe(DROID_ORDERS[0]);
    const all = DROID_ORDERS.map((o) => o.id);
    expect(DROID_ORDERS).toContain(pickOrder(() => 0.3, all));
  });

  it("has at least 60 unique secret words", () => {
    expect(SECRET_WORDS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(SECRET_WORDS).size).toBe(SECRET_WORDS.length);
  });

  it("picks a word from the bank", () => {
    expect(SECRET_WORDS).toContain(pickWord(() => 0.42));
  });
});
