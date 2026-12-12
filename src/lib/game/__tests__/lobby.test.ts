import { describe, expect, it } from "vitest";
import {
  generateRoomCode,
  lobbyStatus,
  nextHost,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  roomCapacity,
  teamForNewPlayer,
} from "../lobby";
import { DEFAULT_SETTINGS } from "../settings";
import type { RoomSettings } from "../types";
import { makeTeam, seededRng } from "./helpers";

const ids = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

const duo: RoomSettings = { ...DEFAULT_SETTINGS, format: "duo" };

describe("room code", () => {
  it("has 5 characters from an alphabet without look-alike characters", () => {
    const rng = seededRng(1);
    for (let i = 0; i < 200; i++) {
      const code = generateRoomCode(rng);
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(code).toMatch(/^[A-Z0-9]{5}$/);
      for (const char of code) expect(ROOM_CODE_ALPHABET).toContain(char);
    }
    for (const lookAlike of ["0", "O", "1", "I", "L"]) {
      expect(ROOM_CODE_ALPHABET).not.toContain(lookAlike);
    }
  });

  it("is reproducible with the same rng", () => {
    expect(generateRoomCode(seededRng(7))).toBe(generateRoomCode(seededRng(7)));
  });
});

describe("room capacity (§2)", () => {
  it("is 5 players in single format and 10 in duo format", () => {
    expect(roomCapacity("single")).toBe(5);
    expect(roomCapacity("duo")).toBe(10);
  });
});

describe("team of a new player (§2)", () => {
  it("is always A in single format, until the team is full", () => {
    expect(teamForNewPlayer([], "single")).toBe("A");
    expect(teamForNewPlayer(makeTeam("A", ids("a", 4)), "single")).toBe("A");
    expect(teamForNewPlayer(makeTeam("A", ids("a", 5)), "single")).toBeNull();
  });

  it("is the smaller team in duo format, A on a tie", () => {
    expect(teamForNewPlayer([], "duo")).toBe("A");
    expect(teamForNewPlayer(makeTeam("A", ["a1"]), "duo")).toBe("B");
    expect(
      teamForNewPlayer(
        [...makeTeam("A", ["a1"]), ...makeTeam("B", ["b1", "b2"])],
        "duo",
      ),
    ).toBe("A");
  });

  it("is null when both teams are full in duo format", () => {
    const full = [...makeTeam("A", ids("a", 5)), ...makeTeam("B", ids("b", 5))];
    expect(teamForNewPlayer(full, "duo")).toBeNull();
  });
});

describe("next host", () => {
  it("is the earliest joined remaining player", () => {
    const players = [
      { id: "p2", joinedAt: "2026-01-01T10:02:00Z" },
      { id: "p1", joinedAt: "2026-01-01T10:01:00Z" },
      { id: "p3", joinedAt: "2026-01-01T10:03:00Z" },
    ];
    expect(nextHost(players)).toBe("p1");
  });

  it("breaks ties on join time by id, and is null when nobody is left", () => {
    const t = "2026-01-01T10:00:00Z";
    expect(
      nextHost([
        { id: "b", joinedAt: t },
        { id: "a", joinedAt: t },
      ]),
    ).toBe("a");
    expect(nextHost([])).toBeNull();
  });
});

describe("lobby status (§2, §3)", () => {
  it("is ready with one valid team in single format", () => {
    const status = lobbyStatus(makeTeam("A", ids("a", 4)), DEFAULT_SETTINGS);
    expect(status.teams).toEqual([
      { team: "A", count: 4, min: 3, max: 5, valid: true },
    ]);
    expect(status.roles.valid).toBe(true);
    expect(status.ready).toBe(true);
  });

  it("reports each team of the duo format separately", () => {
    const players = [
      ...makeTeam("A", ids("a", 4)),
      ...makeTeam("B", ["b1", "b2"]),
    ];
    const status = lobbyStatus(players, duo);
    expect(status.teams).toEqual([
      { team: "A", count: 4, min: 3, max: 5, valid: true },
      { team: "B", count: 2, min: 3, max: 5, valid: false },
    ]);
    expect(status.ready).toBe(false);
  });

  it("is not ready when a team has more than 5 players", () => {
    const status = lobbyStatus(makeTeam("A", ids("a", 6)), DEFAULT_SETTINGS);
    expect(status.teams[0]?.valid).toBe(false);
    expect(status.ready).toBe(false);
  });

  it("is not ready with players in team B in single format", () => {
    const players = [...makeTeam("A", ids("a", 3)), ...makeTeam("B", ["b1"])];
    const status = lobbyStatus(players, DEFAULT_SETTINGS);
    expect(status.strayPlayers).toBe(1);
    expect(status.ready).toBe(false);
  });

  it("is not ready without enough active roles for the largest team", () => {
    const settings: RoomSettings = {
      ...DEFAULT_SETTINGS,
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine"],
        aram: ["impostor", "superhero", "serpentine"],
      },
    };
    const status = lobbyStatus(makeTeam("A", ids("a", 4)), settings);
    expect(status.roles).toEqual({ needed: 3, available: 2, valid: false });
    expect(status.ready).toBe(false);
  });

  it("counts every player as a role to fill when the Impostor is off", () => {
    const settings: RoomSettings = {
      ...DEFAULT_SETTINGS,
      activeRoles: {
        draft: ["superhero", "serpentine", "droid"],
        aram: ["superhero", "serpentine", "droid"],
      },
    };
    const status = lobbyStatus(makeTeam("A", ids("a", 4)), settings);
    expect(status.roles).toEqual({ needed: 4, available: 3, valid: false });
  });

  it("needs a single non-impostor role with the duplicate roles option", () => {
    const settings: RoomSettings = {
      ...DEFAULT_SETTINGS,
      duplicateRoles: true,
      activeRoles: { draft: ["superhero"], aram: ["superhero"] },
    };
    const status = lobbyStatus(makeTeam("A", ids("a", 5)), settings);
    expect(status.roles).toEqual({ needed: 1, available: 1, valid: true });
    expect(status.ready).toBe(true);
  });

  it("counts a second impostor for a team of 5 when the setting is on", () => {
    const settings: RoomSettings = {
      ...DEFAULT_SETTINGS,
      impostorsPerTeam: 2,
      activeRoles: {
        draft: ["impostor", "superhero", "serpentine", "droid"],
        aram: ["impostor", "superhero", "serpentine", "droid"],
      },
    };
    const status = lobbyStatus(makeTeam("A", ids("a", 5)), settings);
    expect(status.roles).toEqual({ needed: 3, available: 3, valid: true });
    expect(status.ready).toBe(true);
  });
});
