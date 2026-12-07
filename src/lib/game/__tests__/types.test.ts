import { describe, expect, it } from "vitest";
import { PHASES, ROLE_IDS, ROOM_FORMATS, TEAM_IDS } from "../types";
import { GameError, InvalidTransitionError } from "../errors";

describe("types", () => {
  it("lists the 9 roles (7 from Among Legends + 2 house roles)", () => {
    expect(ROLE_IDS).toHaveLength(9);
    expect(new Set(ROLE_IDS).size).toBe(9);
  });

  it("has two teams and two room formats", () => {
    expect(TEAM_IDS).toEqual(["A", "B"]);
    expect(ROOM_FORMATS).toEqual(["single", "duo"]);
  });

  it("orders the phases of a round (§4)", () => {
    expect(PHASES).toEqual([
      "LOBBY",
      "REVEAL",
      "PLAYING",
      "STATS",
      "DEBATE",
      "VOTING",
      "SCORING",
      "FINISHED",
    ]);
  });

  it("engine errors carry a stable code", () => {
    const error = new InvalidTransitionError("LOBBY", "END_GAME");
    expect(error).toBeInstanceOf(GameError);
    expect(error.code).toBe("INVALID_TRANSITION");
  });
});
