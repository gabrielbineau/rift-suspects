import { describe, expect, it } from "vitest";
import { assignRoles, impostorCount, requiredRoles } from "../assign";
import { SECRET_WORDS } from "../content/words";
import { InvalidTeamsError, NotEnoughRolesError } from "../errors";
import { DEFAULT_SETTINGS } from "../settings";
import type { Player, RoleAssignment, RoleId, RoomSettings } from "../types";
import { makeTeam, seededRng } from "./helpers";

/** The same active roles in both modes. */
const both = (roles: RoleId[]): RoomSettings["activeRoles"] => ({
  draft: roles,
  aram: roles,
});

const settings = (over: Partial<RoomSettings> = {}): RoomSettings => ({
  ...DEFAULT_SETTINGS,
  ...over,
});

const ids = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

const byTeam = (assignments: RoleAssignment[], team: "A" | "B") =>
  assignments.filter((a) => a.team === team);

const rolesOf = (assignments: RoleAssignment[]) =>
  assignments.map((a) => a.role);

const ALL_ROLES: RoleId[] = [
  "impostor",
  "superhero",
  "serpentine",
  "droid",
  "twoFace",
  "romeo",
  "swindler",
  "oracle",
  "chatterbox",
];

describe("impostorCount (§3)", () => {
  it("gives 1 impostor by default", () => {
    for (const size of [3, 4, 5]) expect(impostorCount(size, 1)).toBe(1);
  });

  it("gives 2 impostors only to teams of 5 when the setting asks for 2", () => {
    expect(impostorCount(5, 2)).toBe(2);
    expect(impostorCount(4, 2)).toBe(1);
    expect(impostorCount(3, 2)).toBe(1);
  });
});

describe("assignRoles: distribution per team (§3)", () => {
  const duo: Player[] = [
    ...makeTeam("A", ids("a", 5)),
    ...makeTeam("B", ids("b", 3)),
  ];

  it("gives exactly one role to every player of the room, and to nobody else", () => {
    const result = assignRoles(duo, settings({ format: "duo" }), seededRng(1));
    expect(result.map((a) => a.playerId).sort()).toEqual(
      duo.map((p) => p.id).sort(),
    );
    for (const a of result) {
      expect(a.team).toBe(duo.find((p) => p.id === a.playerId)?.team);
    }
  });

  it("gives every team at least 1 impostor, for many seeds", () => {
    for (let seed = 0; seed < 100; seed++) {
      const result = assignRoles(
        duo,
        settings({ format: "duo" }),
        seededRng(seed),
      );
      for (const team of ["A", "B"] as const) {
        expect(
          rolesOf(byTeam(result, team)).filter((r) => r === "impostor"),
        ).toHaveLength(1);
      }
    }
  });

  it("gives 2 impostors to a team of 5 when the setting is 2, and 1 to a team of 3", () => {
    const result = assignRoles(
      duo,
      settings({ format: "duo", impostorsPerTeam: 2 }),
      seededRng(7),
    );
    expect(
      rolesOf(byTeam(result, "A")).filter((r) => r === "impostor"),
    ).toHaveLength(2);
    expect(
      rolesOf(byTeam(result, "B")).filter((r) => r === "impostor"),
    ).toHaveLength(1);
  });

  it("never gives the same non-impostor role twice in a team", () => {
    for (let seed = 0; seed < 100; seed++) {
      const result = assignRoles(
        duo,
        settings({
          format: "duo",
          activeRoles: both(ALL_ROLES),
          impostorsPerTeam: 2,
        }),
        seededRng(seed),
      );
      for (const team of ["A", "B"] as const) {
        const others = rolesOf(byTeam(result, team)).filter(
          (r) => r !== "impostor",
        );
        expect(new Set(others).size).toBe(others.length);
      }
    }
  });

  it("only uses active roles", () => {
    const active: RoleId[] = ["impostor", "superhero", "romeo", "swindler"];
    for (let seed = 0; seed < 50; seed++) {
      const result = assignRoles(
        makeTeam("A", ids("a", 4)),
        settings({ activeRoles: both(active) }),
        seededRng(seed),
      );
      for (const role of rolesOf(result)) expect(active).toContain(role);
    }
  });

  it("does not always put every active role in play", () => {
    const seen = new Set<RoleId>();
    for (let seed = 0; seed < 100; seed++) {
      const result = assignRoles(
        makeTeam("A", ids("a", 3)),
        settings(),
        seededRng(seed),
      );
      expect(result).toHaveLength(3);
      rolesOf(result).forEach((r) => seen.add(r));
    }
    // With 3 players, only 3 of the 7 default roles are in play each round,
    // but over many rounds every one of them shows up.
    expect([...seen].sort()).toEqual(
      [...DEFAULT_SETTINGS.activeRoles.draft].sort(),
    );
  });

  it("distributes the two teams independently (the same role can exist in both)", () => {
    const active: RoleId[] = ["impostor", "superhero", "romeo"];
    const result = assignRoles(
      [...makeTeam("A", ids("a", 3)), ...makeTeam("B", ids("b", 3))],
      settings({ format: "duo", activeRoles: both(active) }),
      seededRng(3),
    );
    expect(rolesOf(byTeam(result, "A")).sort()).toEqual([
      "impostor",
      "romeo",
      "superhero",
    ]);
    expect(rolesOf(byTeam(result, "B")).sort()).toEqual([
      "impostor",
      "romeo",
      "superhero",
    ]);
  });

  it("is deterministic for a given rng, and random across seeds", () => {
    const players = makeTeam("A", ids("a", 5));
    const run = (seed: number) =>
      assignRoles(players, settings(), seededRng(seed));
    expect(run(123)).toEqual(run(123));

    const impostors = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      impostors.add(
        run(seed).find((a) => a.role === "impostor")?.playerId ?? "",
      );
    }
    expect([...impostors].sort()).toEqual(ids("a", 5));
  });

  it("refuses invalid teams with a typed error", () => {
    expect(() =>
      assignRoles(makeTeam("A", ids("a", 2)), settings(), seededRng(1)),
    ).toThrow(InvalidTeamsError);
  });
});

describe("assignRoles: not enough roles (§3)", () => {
  it("needs (size of the largest team − impostors) non-impostor active roles", () => {
    const fiveVsThree = [
      ...makeTeam("A", ids("a", 5)),
      ...makeTeam("B", ids("b", 3)),
    ];
    expect(requiredRoles(fiveVsThree, settings({ format: "duo" }))).toBe(4);
    expect(
      requiredRoles(
        fiveVsThree,
        settings({ format: "duo", impostorsPerTeam: 2 }),
      ),
    ).toBe(3);
  });

  it("throws a typed error when the largest team cannot be filled", () => {
    const fiveVsThree = [
      ...makeTeam("A", ids("a", 5)),
      ...makeTeam("B", ids("b", 3)),
    ];
    const s = settings({
      format: "duo",
      activeRoles: both(["impostor", "superhero", "romeo", "droid"]),
    });
    let error: unknown;
    try {
      assignRoles(fiveVsThree, s, seededRng(1));
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(NotEnoughRolesError);
    expect(error).toMatchObject({
      needed: 4,
      available: 3,
      code: "NOT_ENOUGH_ROLES",
    });
  });

  it("accepts exactly enough roles", () => {
    const s = settings({
      activeRoles: both(["impostor", "superhero", "romeo"]),
    });
    expect(() =>
      assignRoles(makeTeam("A", ids("a", 3)), s, seededRng(1)),
    ).not.toThrow();
  });
});

describe("assignRoles: Impostor turned off (§3)", () => {
  const active: RoleId[] = [
    "superhero",
    "serpentine",
    "romeo",
    "droid",
    "mime",
  ];

  it("deals no Impostor when the host turned it off", () => {
    const duo = [...makeTeam("A", ids("a", 5)), ...makeTeam("B", ids("b", 3))];
    for (let seed = 0; seed < 50; seed++) {
      const result = assignRoles(
        duo,
        settings({
          format: "duo",
          impostorsPerTeam: 2,
          activeRoles: both(active),
        }),
        seededRng(seed),
      );
      expect(rolesOf(result)).not.toContain("impostor");
      for (const team of ["A", "B"] as const) {
        const roles = rolesOf(byTeam(result, team));
        expect(new Set(roles).size).toBe(roles.length);
      }
    }
  });

  it("needs a non-impostor role for every player then", () => {
    const five = makeTeam("A", ids("a", 5));
    expect(requiredRoles(five, settings({ activeRoles: both(active) }))).toBe(
      5,
    );
    expect(() =>
      assignRoles(
        five,
        settings({
          activeRoles: both(["superhero", "romeo", "droid", "mime"]),
        }),
        seededRng(1),
      ),
    ).toThrow(NotEnoughRolesError);
  });
});

describe("assignRoles: duplicate roles option (§3)", () => {
  const five = makeTeam("A", ids("a", 5));

  it("still deals the Impostor count, and draws the others with repeats", () => {
    const s = settings({
      duplicateRoles: true,
      impostorsPerTeam: 2,
      activeRoles: both(["impostor", "superhero", "romeo"]),
    });
    let sawRepeat = false;
    for (let seed = 0; seed < 50; seed++) {
      const roles = rolesOf(assignRoles(five, s, seededRng(seed)));
      expect(roles.filter((r) => r === "impostor")).toHaveLength(2);
      const others = roles.filter((r) => r !== "impostor");
      expect(others.every((r) => r === "superhero" || r === "romeo")).toBe(
        true,
      );
      if (new Set(others).size < others.length) sawRepeat = true;
    }
    expect(sawRepeat).toBe(true);
  });

  it("can give every player the same role, with no maximum", () => {
    const s = settings({
      duplicateRoles: true,
      activeRoles: both(["superhero", "romeo"]),
    });
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      seen.add(
        rolesOf(assignRoles(five, s, seededRng(seed)))
          .sort()
          .join(),
      );
    }
    expect(seen).toContain(Array(5).fill("superhero").join());
    expect(seen).toContain(Array(5).fill("romeo").join());
  });

  it("works with a single active role", () => {
    const s = settings({ duplicateRoles: true, activeRoles: both(["mime"]) });
    expect(requiredRoles(five, s)).toBe(1);
    expect(rolesOf(assignRoles(five, s, seededRng(3)))).toEqual(
      Array(5).fill("mime"),
    );
  });

  it("needs only 1 non-impostor active role", () => {
    const s = settings({
      duplicateRoles: true,
      activeRoles: both(["impostor"]),
    });
    expect(requiredRoles(five, s)).toBe(1);
    expect(() => assignRoles(five, s, seededRng(1))).toThrow(
      NotEnoughRolesError,
    );
    expect(
      requiredRoles(
        five,
        settings({ duplicateRoles: true, activeRoles: both([]) }),
      ),
    ).toBe(1);
  });

  it("still gives the Oracle a non-impostor teammate's role", () => {
    const s = settings({
      duplicateRoles: true,
      impostorsPerTeam: 2,
      activeRoles: both(["impostor", "oracle", "romeo"]),
    });
    for (let seed = 0; seed < 100; seed++) {
      const result = assignRoles(five, s, seededRng(seed));
      for (const oracle of result.filter((a) => a.role === "oracle")) {
        if (oracle.secret?.kind !== "oracle") throw new Error("no vision");
        const { targetId, targetRole } = oracle.secret;
        expect(targetId).not.toBe(oracle.playerId);
        expect(targetRole).not.toBe("impostor");
        expect(result.find((a) => a.playerId === targetId)?.role).toBe(
          targetRole,
        );
      }
    }
  });
});

describe("assignRoles: secret info (§3)", () => {
  const players = makeTeam("A", ids("a", 5));
  const all = settings({ activeRoles: both(ALL_ROLES) });
  const runs = Array.from({ length: 150 }, (_, seed) =>
    assignRoles(players, all, seededRng(seed)),
  );

  it("gives Roméo a soulmate who is another member of the same team", () => {
    const duo = [...makeTeam("A", ids("a", 3)), ...makeTeam("B", ids("b", 3))];
    const s = settings({
      format: "duo",
      activeRoles: both(["impostor", "romeo", "superhero"]),
    });
    for (let seed = 0; seed < 50; seed++) {
      const result = assignRoles(duo, s, seededRng(seed));
      for (const romeo of result.filter((a) => a.role === "romeo")) {
        expect(romeo.secret?.kind).toBe("romeo");
        if (romeo.secret?.kind !== "romeo") continue;
        const { soulmateId } = romeo.secret;
        const soulmate = result.find((a) => a.playerId === soulmateId);
        expect(soulmate?.team).toBe(romeo.team);
        expect(soulmate?.playerId).not.toBe(romeo.playerId);
      }
    }
  });

  it("shows the Oracle the exact role of a teammate who is not the Impostor", () => {
    const duo = [...makeTeam("A", ids("a", 3)), ...makeTeam("B", ids("b", 3))];
    const s = settings({
      format: "duo",
      activeRoles: both(["impostor", "oracle", "superhero"]),
    });
    for (let seed = 0; seed < 50; seed++) {
      const result = assignRoles(duo, s, seededRng(seed));
      for (const oracle of result.filter((a) => a.role === "oracle")) {
        if (oracle.secret?.kind !== "oracle")
          throw new Error("missing oracle secret");
        const { targetId, targetRole } = oracle.secret;
        const target = result.find((a) => a.playerId === targetId);
        expect(target?.team).toBe(oracle.team);
        expect(target?.playerId).not.toBe(oracle.playerId);
        expect(target?.role).not.toBe("impostor");
        expect(targetRole).toBe(target?.role);
      }
    }
  });

  it("gives the Bavard a secret word from the bank", () => {
    const words = runs
      .flat()
      .filter((a) => a.role === "chatterbox")
      .map((a) => (a.secret?.kind === "chatterbox" ? a.secret.word : null));
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) expect(SECRET_WORDS).toContain(word);
  });

  it("gives the Double-face a random starting mode", () => {
    const modes = new Set(
      runs
        .flat()
        .filter((a) => a.role === "twoFace")
        .map((a) => (a.secret?.kind === "twoFace" ? a.secret.startMode : null)),
    );
    expect([...modes].sort()).toEqual(["ally", "impostor"]);
  });

  it("gives no secret info to the other roles", () => {
    for (const a of runs.flat()) {
      if (
        ["impostor", "superhero", "serpentine", "droid", "swindler"].includes(
          a.role,
        )
      ) {
        expect(a.secret).toBeNull();
      }
    }
  });
});
