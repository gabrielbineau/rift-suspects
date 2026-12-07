import "server-only";
import { randomInt } from "node:crypto";
import type { Rng } from "@/lib/game";

const RANGE = 2 ** 48 - 1;

/** Cryptographic rng for the engine, server-side only: players cannot predict roles. */
export const secureRng: Rng = () => randomInt(RANGE) / RANGE;
