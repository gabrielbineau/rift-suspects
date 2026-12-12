import { describe, expect, it } from "vitest";
import { assignRoles } from "../assign";
import { lobbyStatus } from "../lobby";
import { seededRng } from "./helpers";
import { DEFAULT_ACTIVE_ROLES, ROLES, rolesOfMode } from "../roles";
import {
  activeRolesOf,
  DEFAULT_SETTINGS,
  parseSettings,
  withGameMode,
} from "../settings";
import { GAME_MODES, ROLE_IDS, type Player, type RoleId } from "../types";

const team: Player[] = ["a", "b", "c"].map((id) => ({
  id,
  nickname: id,
  team: "A",
}));

describe("game modes: Draft and ARAM (§2)", () => {
  it("has two modes, Draft by default", () => {
    expect(GAME_MODES).toEqual(["draft", "aram"]);
    expect(DEFAULT_SETTINGS.gameMode).toBe("draft");
    expect(parseSettings({}).gameMode).toBe("draft");
    expect(() => parseSettings({ gameMode: "urf" })).toThrow();
  });

  it("every role exists in both modes, except the Néophyte (ARAM only)", () => {
    for (const id of ROLE_IDS.filter((r) => r !== "neophyte"))
      expect(ROLES[id].modes).toEqual(GAME_MODES);
    expect(ROLES.neophyte.modes).toEqual(["aram"]);
    expect(ROLES.mime.modes).toEqual(["draft", "aram"]);
    expect(ROLES.thief.modes).toEqual(["draft", "aram"]);
    expect(rolesOfMode("draft")).toEqual(
      ROLE_IDS.filter((r) => r !== "neophyte"),
    );
    expect(rolesOfMode("aram")).toEqual([...ROLE_IDS]);
  });

  it("keeps a separate list of active roles per mode, the Among Legends roles by default", () => {
    expect(DEFAULT_SETTINGS.activeRoles.draft).toEqual(
      DEFAULT_ACTIVE_ROLES.draft,
    );
    expect(DEFAULT_SETTINGS.activeRoles.aram).toEqual(
      DEFAULT_ACTIVE_ROLES.aram,
    );
    expect(DEFAULT_ACTIVE_ROLES.draft).not.toContain("oracle");
    expect(DEFAULT_ACTIVE_ROLES.aram).not.toContain("chatterbox");
  });

  it("uses the list of the chosen mode", () => {
    const settings = parseSettings({
      gameMode: "aram",
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine"],
        aram: ["impostor", "romeo", "droid"],
      },
    });
    expect(activeRolesOf(settings)).toEqual(["impostor", "romeo", "droid"]);
    expect(activeRolesOf({ ...settings, gameMode: "draft" })).toEqual([
      "impostor",
      "superhero",
      "serpentine",
    ]);
  });

  it("deals the roles of the chosen mode only", () => {
    const settings = parseSettings({
      gameMode: "aram",
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine"],
        aram: ["impostor", "romeo", "droid"],
      },
    });
    for (let seed = 0; seed < 30; seed++) {
      const roles = assignRoles(team, settings, seededRng(seed)).map(
        (a) => a.role,
      );
      expect([...roles].sort()).toEqual<RoleId[]>([
        "droid",
        "impostor",
        "romeo",
      ]);
    }
  });

  it("checks the lobby against the roles of the chosen mode", () => {
    const settings = parseSettings({
      gameMode: "aram",
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine"],
        aram: ["impostor", "romeo"],
      },
    });
    expect(lobbyStatus(team, settings).roles.valid).toBe(false);
    expect(
      lobbyStatus(team, { ...settings, gameMode: "draft" }).roles.valid,
    ).toBe(true);
  });

  it("each mode keeps the Escroc with the Impostor, and has no duplicate", () => {
    expect(() =>
      parseSettings({
        activeRoles: { draft: ["superhero", "swindler"], aram: ["impostor"] },
      }),
    ).toThrow();
    expect(() =>
      parseSettings({
        activeRoles: {
          draft: ["impostor"],
          aram: ["impostor", "romeo", "romeo"],
        },
      }),
    ).toThrow();
  });

  it("reads settings saved before v1.1 (one list of roles) as the list of both modes", () => {
    const settings = parseSettings({ activeRoles: ["impostor", "oracle"] });
    expect(settings.activeRoles).toEqual({
      draft: ["impostor", "oracle"],
      aram: ["impostor", "oracle"],
    });
  });

  describe("changing mode between two rounds", () => {
    const settings = parseSettings({
      gameMode: "draft",
      rounds: 5,
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine"],
        aram: ["impostor", "romeo", "droid"],
      },
    });

    it("only changes the mode: the role lists and the other settings stay", () => {
      const next = withGameMode(settings, "aram");
      expect(next).toEqual({ ...settings, gameMode: "aram" });
      expect(settings.gameMode).toBe("draft");
    });

    it("deals the next round with the roles of the new mode", () => {
      const next = withGameMode(settings, "aram");
      for (let seed = 0; seed < 30; seed++) {
        const roles = assignRoles(team, next, seededRng(seed)).map(
          (a) => a.role,
        );
        expect([...roles].sort()).toEqual<RoleId[]>([
          "droid",
          "impostor",
          "romeo",
        ]);
      }
    });

    it("checks the roles of the new mode", () => {
      const tooFew = parseSettings({
        activeRoles: {
          draft: ["impostor", "superhero", "serpentine"],
          aram: ["impostor", "romeo"],
        },
      });
      expect(lobbyStatus(team, tooFew).roles.valid).toBe(true);
      expect(lobbyStatus(team, withGameMode(tooFew, "aram")).roles.valid).toBe(
        false,
      );
    });
  });
});
