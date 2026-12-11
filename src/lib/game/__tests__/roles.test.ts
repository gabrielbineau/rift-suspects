import { describe, expect, it } from "vitest";
import {
  DEFAULT_ACTIVE_ROLES,
  ROLES,
  RULE_CHECKED_ROLES,
  getRole,
} from "../roles";
import { ROLE_IDS } from "../types";

describe("roles (§3)", () => {
  it("defines every role with a name, an objective and a description", () => {
    for (const id of ROLE_IDS) {
      const role = getRole(id);
      expect(role.id).toBe(id);
      expect(role.name.length).toBeGreaterThan(0);
      expect(role.objective.length).toBeGreaterThan(0);
      expect(role.description.length).toBeGreaterThan(0);
    }
  });

  it("enables the 7 Among Legends roles by default, in each mode", () => {
    const amongLegends = [
      "impostor",
      "superhero",
      "serpentine",
      "droid",
      "twoFace",
      "romeo",
      "swindler",
    ].sort();
    expect([...DEFAULT_ACTIVE_ROLES.draft].sort()).toEqual(amongLegends);
    expect([...DEFAULT_ACTIVE_ROLES.aram].sort()).toEqual(amongLegends);
  });

  it("disables the 6 house roles (Oracle, Bavard, Néophyte, Mime, Voleur, Bipolaire) by default", () => {
    for (const id of [
      "oracle",
      "chatterbox",
      "neophyte",
      "mime",
      "thief",
      "bipolar",
    ] as const) {
      expect(ROLES[id].origin).toBe("house");
      expect(ROLES[id].enabledByDefault).toBe(false);
    }
  });

  it("declares the secret info each role receives", () => {
    expect(ROLES.romeo.secretInfo).toBe("soulmate");
    expect(ROLES.oracle.secretInfo).toBe("oracleVision");
    expect(ROLES.chatterbox.secretInfo).toBe("secretWord");
    expect(ROLES.twoFace.secretInfo).toBe("twoFaceMode");
    expect(ROLES.bipolar.secretInfo).toBe("bipolarMood");
    expect(ROLES.droid.secretInfo).toBe("droidOrders");
    for (const id of [
      "impostor",
      "superhero",
      "serpentine",
      "swindler",
      "neophyte",
      "mime",
      "thief",
    ] as const) {
      expect(ROLES[id].secretInfo).toBe("none");
    }
  });

  it("puts the rules of Roméo and Droïde to a vote when the option is on (the Bavard ticks his words instead)", () => {
    expect([...RULE_CHECKED_ROLES].sort()).toEqual(["droid", "romeo"]);
  });
});
