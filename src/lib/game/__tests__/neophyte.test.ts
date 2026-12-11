import { describe, expect, it } from "vitest";
import { assignRoles } from "../assign";
import { lobbyStatus } from "../lobby";
import { DEFAULT_ACTIVE_ROLES, ROLES, rolesOfMode } from "../roles";
import { activeRolesOf, parseSettings } from "../settings";
import { validateBallot } from "../votes";
import type { RoleId } from "../types";
import { makeTeam, seededRng } from "./helpers";

const team = makeTeam("A", ["a", "b", "c"]);

/** Settings where the Néophyte is one of the 3 ARAM roles, so it is always dealt. */
const aramWithNeophyte = parseSettings({
  gameMode: "aram",
  activeRoles: {
    draft: ["impostor", "superhero", "serpentine"],
    aram: ["impostor", "superhero", "neophyte"],
  },
});

describe("Néophyte: house role, ARAM only (§2, §3)", () => {
  it("is a house role, off by default, with no secret info", () => {
    expect(ROLES.neophyte.name).toBe("Néophyte");
    expect(ROLES.neophyte.origin).toBe("house");
    expect(ROLES.neophyte.enabledByDefault).toBe(false);
    expect(ROLES.neophyte.secretInfo).toBe("none");
  });

  it("exists in ARAM only", () => {
    expect(ROLES.neophyte.modes).toEqual(["aram"]);
    expect(rolesOfMode("aram")).toContain("neophyte");
    expect(rolesOfMode("draft")).not.toContain("neophyte");
  });

  it("is not active by default, in either mode", () => {
    expect(DEFAULT_ACTIVE_ROLES.aram).not.toContain("neophyte");
    expect(DEFAULT_ACTIVE_ROLES.draft).not.toContain("neophyte");
  });

  it("can be turned on in the ARAM list", () => {
    expect(aramWithNeophyte.activeRoles.aram).toContain("neophyte");
    expect(activeRolesOf(aramWithNeophyte)).toContain("neophyte");
  });

  it("cannot be turned on in the Draft list", () => {
    expect(() =>
      parseSettings({
        activeRoles: {
          draft: ["impostor", "superhero", "neophyte"],
          aram: ["impostor", "superhero", "serpentine"],
        },
      }),
    ).toThrow(/roleNotInMode/);
  });

  it("is dealt in ARAM, with no secret", () => {
    for (let seed = 0; seed < 30; seed++) {
      const result = assignRoles(team, aramWithNeophyte, seededRng(seed));
      const neophytes = result.filter((a) => a.role === "neophyte");
      expect(neophytes).toHaveLength(1);
      expect(neophytes[0]?.secret).toBeNull();
    }
  });

  it("is never dealt in Draft, even when it is on in the ARAM list", () => {
    const draft = { ...aramWithNeophyte, gameMode: "draft" as const };
    for (let seed = 0; seed < 30; seed++) {
      const roles = assignRoles(team, draft, seededRng(seed)).map(
        (a) => a.role,
      );
      expect(roles).not.toContain("neophyte");
    }
  });

  it("counts as an active role for the lobby check in ARAM only", () => {
    // 3 players, 1 Impostor: 2 non-Impostor roles are needed.
    const onlyNeophyte = parseSettings({
      gameMode: "aram",
      activeRoles: {
        draft: ["impostor", "superhero"],
        aram: ["impostor", "superhero", "neophyte"],
      },
    });
    expect(lobbyStatus(team, onlyNeophyte).roles.valid).toBe(true);
    expect(
      lobbyStatus(team, { ...onlyNeophyte, gameMode: "draft" }).roles.valid,
    ).toBe(false);
  });

  it("can be guessed in the vote when it is active, not otherwise", () => {
    const members = ["a", "b", "c"].map((playerId) => ({
      playerId,
      team: "A" as const,
    }));
    const ballot = [
      { targetId: "b", guessedRole: "neophyte" as RoleId },
      { targetId: "c", guessedRole: "impostor" as RoleId },
    ];
    expect(() =>
      validateBallot({
        voterId: "a",
        ballot,
        members,
        activeRoles: activeRolesOf(aramWithNeophyte),
      }),
    ).not.toThrow();
    expect(() =>
      validateBallot({
        voterId: "a",
        ballot,
        members,
        activeRoles: activeRolesOf({
          ...aramWithNeophyte,
          gameMode: "draft",
        }),
      }),
    ).toThrow(/inactiveRole/);
  });
});
