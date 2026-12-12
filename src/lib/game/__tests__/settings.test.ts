import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING, DEFAULT_SETTINGS, parseSettings } from "../settings";

describe("settings", () => {
  it("fills every value with its default from an empty object", () => {
    expect(parseSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it("defaults: 1 team format, 1 impostor, 4 min vote, rule checks off", () => {
    expect(DEFAULT_SETTINGS.format).toBe("single");
    expect(DEFAULT_SETTINGS.impostorsPerTeam).toBe(1);
    expect(DEFAULT_SETTINGS.votingSeconds).toBe(240);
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
    expect(DEFAULT_SCORING.neophyte).toEqual({ win: 2, loss: -2 });
    expect(DEFAULT_SCORING.mime).toEqual({ win: 2, loss: -2 });
    expect(DEFAULT_SCORING.thief).toEqual({
      win: 2,
      loss: -2,
      topKills: 1,
      fewestDamage: 1,
    });
    expect(DEFAULT_SCORING.chatterbox).toEqual({
      win: 2,
      loss: -2,
      wordsUnder25: -2,
      wordsUnder50: -1,
      wordsOver50: 1,
      wordsOver75: 2,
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
    expect(() => parseSettings({ votingSeconds: -1 })).toThrow();
    expect(() => parseSettings({ votingSeconds: 1801 })).toThrow();
    expect(() =>
      parseSettings({ scoring: { universal: { correctGuess: 1.5 } } }),
    ).toThrow();
  });

  it("accepts a vote of up to 30 min, the debate now happening during the vote", () => {
    expect(parseSettings({ votingSeconds: 1800 }).votingSeconds).toBe(1800);
  });

  it("drops the old debate duration of settings saved before v1.1", () => {
    expect(parseSettings({ debateSeconds: 300 })).toEqual(DEFAULT_SETTINGS);
  });

  it("role timings: Droïde every 4 to 7 min, Double-face every 7 min, Bavard every 5 min (§4)", () => {
    expect(DEFAULT_SETTINGS.droidOrderMinMinutes).toBe(4);
    expect(DEFAULT_SETTINGS.droidOrderMaxMinutes).toBe(7);
    expect(DEFAULT_SETTINGS.twoFaceSwitchMinutes).toBe(7);
    expect(DEFAULT_SETTINGS.chatterboxWordMinutes).toBe(5);
  });

  it("accepts role timings from 1 to 20 minutes", () => {
    const settings = parseSettings({
      droidOrderMinMinutes: 1,
      droidOrderMaxMinutes: 20,
      twoFaceSwitchMinutes: 20,
      chatterboxWordMinutes: 1,
    });
    expect(settings.droidOrderMinMinutes).toBe(1);
    expect(settings.droidOrderMaxMinutes).toBe(20);
    expect(settings.twoFaceSwitchMinutes).toBe(20);
    expect(settings.chatterboxWordMinutes).toBe(1);
    for (const key of [
      "droidOrderMinMinutes",
      "droidOrderMaxMinutes",
      "twoFaceSwitchMinutes",
      "chatterboxWordMinutes",
    ]) {
      expect(() => parseSettings({ [key]: 0 })).toThrow();
      expect(() => parseSettings({ [key]: 21 })).toThrow();
      expect(() => parseSettings({ [key]: 2.5 })).toThrow();
    }
  });

  it("lets the Droïde's minimum equal its maximum, but not exceed it", () => {
    expect(
      parseSettings({ droidOrderMinMinutes: 5, droidOrderMaxMinutes: 5 })
        .droidOrderMaxMinutes,
    ).toBe(5);
    expect(() =>
      parseSettings({ droidOrderMinMinutes: 8, droidOrderMaxMinutes: 7 }),
    ).toThrow();
  });

  it("lets the host turn the Impostor off", () => {
    expect(
      parseSettings({ activeRoles: ["superhero", "romeo"] }).activeRoles.draft,
    ).toEqual(["superhero", "romeo"]);
  });

  it("rejects the Escroc without the Impostor", () => {
    expect(() =>
      parseSettings({ activeRoles: ["superhero", "swindler"] }),
    ).toThrow(/roleRequirementMissing/);
    expect(
      parseSettings({ activeRoles: ["impostor", "swindler"] }).activeRoles.aram,
    ).toEqual(["impostor", "swindler"]);
  });

  it("turns duplicate roles off by default", () => {
    expect(DEFAULT_SETTINGS.duplicateRoles).toBe(false);
    expect(parseSettings({}).duplicateRoles).toBe(false);
    expect(parseSettings({ duplicateRoles: true }).duplicateRoles).toBe(true);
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
    expect(settings.activeRoles.draft).toEqual([
      "impostor",
      "oracle",
      "chatterbox",
    ]);
  });
});
