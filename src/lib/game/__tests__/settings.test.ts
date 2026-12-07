import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING, DEFAULT_SETTINGS, parseSettings } from "../settings";

describe("settings", () => {
  it("fills every value with its default from an empty object", () => {
    expect(parseSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it("defaults: 1 team format, 1 impostor, 5 min debate, 3 min vote, rule checks off", () => {
    expect(DEFAULT_SETTINGS.format).toBe("single");
    expect(DEFAULT_SETTINGS.impostorsPerTeam).toBe(1);
    expect(DEFAULT_SETTINGS.debateSeconds).toBe(300);
    expect(DEFAULT_SETTINGS.votingSeconds).toBe(180);
    expect(DEFAULT_SETTINGS.votedRuleChecks).toBe(false);
  });

  it("uses the §7 scale by default", () => {
    expect(DEFAULT_SCORING.universal).toEqual({
      correctGuess: 1,
      wrongGuess: -1,
      discovered: -1,
      undiscovered: 1,
    });
    expect(DEFAULT_SCORING.impostor).toEqual({
      win: -3,
      loss: 2,
      notDesignatedImpostor: 1,
    });
    expect(DEFAULT_SCORING.superhero).toEqual({
      win: 2,
      loss: -3,
      topDamage: 1,
      topAssists: 1,
      topKills: 1,
    });
    expect(DEFAULT_SCORING.serpentine).toEqual({
      win: 2,
      loss: -2,
      topDamage: 1,
      topDeaths: 1,
    });
    expect(DEFAULT_SCORING.twoFace).toEqual({ goodTiming: 2 });
    expect(DEFAULT_SCORING.romeo).toEqual({
      win: 2,
      loss: -2,
      ruleRespected: 1,
    });
    expect(DEFAULT_SCORING.droid).toEqual({
      win: 2,
      loss: -2,
      ruleRespected: 1,
    });
    expect(DEFAULT_SCORING.swindler).toEqual({
      win: 2,
      loss: -3,
      designatedImpostor: 1,
    });
    expect(DEFAULT_SCORING.oracle).toEqual({ win: 2, loss: -2 });
    expect(DEFAULT_SCORING.chatterbox).toEqual({
      win: 2,
      loss: -2,
      ruleRespected: 1,
    });
  });

  it("keeps defaults for the scale values that are not overridden", () => {
    const settings = parseSettings({ scoring: { impostor: { win: -5 } } });
    expect(settings.scoring.impostor).toEqual({
      win: -5,
      loss: 2,
      notDesignatedImpostor: 1,
    });
    expect(settings.scoring.superhero).toEqual(DEFAULT_SCORING.superhero);
  });

  it("rejects an invalid format, impostor count or duration", () => {
    expect(() => parseSettings({ format: "trio" })).toThrow();
    expect(() => parseSettings({ impostorsPerTeam: 3 })).toThrow();
    expect(() => parseSettings({ debateSeconds: -1 })).toThrow();
    expect(() =>
      parseSettings({ scoring: { universal: { correctGuess: 1.5 } } }),
    ).toThrow();
  });

  it("requires the Impostor among the active roles", () => {
    expect(() =>
      parseSettings({ activeRoles: ["superhero", "romeo"] }),
    ).toThrow();
  });

  it("rejects unknown or duplicate roles", () => {
    expect(() =>
      parseSettings({ activeRoles: ["impostor", "wizard"] }),
    ).toThrow();
    expect(() =>
      parseSettings({ activeRoles: ["impostor", "romeo", "romeo"] }),
    ).toThrow();
  });

  it("lets the host enable the house roles", () => {
    const settings = parseSettings({
      activeRoles: ["impostor", "oracle", "chatterbox"],
    });
    expect(settings.activeRoles).toEqual(["impostor", "oracle", "chatterbox"]);
  });
});
