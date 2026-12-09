import { describe, expect, it } from "vitest";
import { InvalidVoteError } from "../errors";
import type { RoleAssignment, RoleGuess, RoleId, TeamId } from "../types";
import {
  ballotSchema,
  countedRuleChecks,
  isRuleRespected,
  ruleCheckBallotSchema,
  tallyVotes,
  validateBallot,
  validateRuleChecks,
  type Ballot,
} from "../votes";

const assign = (
  playerId: string,
  role: RoleId,
  team: TeamId = "A",
): RoleAssignment => ({
  playerId,
  team,
  role,
  secret: null,
});
const guess = (
  voterId: string,
  targetId: string,
  guessedRole: RoleId,
): RoleGuess => ({
  voterId,
  targetId,
  guessedRole,
});

// Team A: anna, bilal, chloe, dylan. Team B: emma, farid, gael.
const members = [
  ...["anna", "bilal", "chloe", "dylan"].map((playerId) => ({
    playerId,
    team: "A" as const,
  })),
  ...["emma", "farid", "gael"].map((playerId) => ({
    playerId,
    team: "B" as const,
  })),
];
const activeRoles: RoleId[] = [
  "impostor",
  "superhero",
  "swindler",
  "serpentine",
  "romeo",
];

const validate = (voterId: string, ballot: Ballot) =>
  validateBallot({ voterId, ballot, members, activeRoles });

const issueOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof InvalidVoteError) return e.issue;
    throw e;
  }
  return null;
};

describe("validateBallot (§6)", () => {
  it("accepts one active role for each teammate, the same role several times included", () => {
    const result = validate("anna", [
      { targetId: "bilal", guessedRole: "impostor" },
      { targetId: "chloe", guessedRole: "impostor" },
      { targetId: "dylan", guessedRole: "romeo" },
    ]);
    expect(result).toEqual([
      guess("anna", "bilal", "impostor"),
      guess("anna", "chloe", "impostor"),
      guess("anna", "dylan", "romeo"),
    ]);
  });

  it("only covers the voter's own team (team B votes on team B)", () => {
    expect(
      validate("emma", [
        { targetId: "farid", guessedRole: "superhero" },
        { targetId: "gael", guessedRole: "impostor" },
      ]),
    ).toHaveLength(2);
  });

  it("refuses an incomplete ballot", () => {
    expect(
      issueOf(() =>
        validate("anna", [
          { targetId: "bilal", guessedRole: "impostor" },
          { targetId: "chloe", guessedRole: "romeo" },
        ]),
      ),
    ).toBe("missingTarget");
  });

  it("refuses a vote about oneself", () => {
    expect(
      issueOf(() =>
        validate("anna", [{ targetId: "anna", guessedRole: "impostor" }]),
      ),
    ).toBe("selfVote");
  });

  it("refuses a vote about a player of the other team", () => {
    expect(
      issueOf(() =>
        validate("anna", [{ targetId: "emma", guessedRole: "impostor" }]),
      ),
    ).toBe("notTeammate");
  });

  it("refuses a role that is not active", () => {
    expect(
      issueOf(() =>
        validate("anna", [{ targetId: "bilal", guessedRole: "oracle" }]),
      ),
    ).toBe("inactiveRole");
  });

  it("refuses two votes about the same teammate", () => {
    expect(
      issueOf(() =>
        validate("anna", [
          { targetId: "bilal", guessedRole: "impostor" },
          { targetId: "bilal", guessedRole: "romeo" },
          { targetId: "chloe", guessedRole: "romeo" },
        ]),
      ),
    ).toBe("duplicateTarget");
  });

  it("refuses a voter who is not in the room", () => {
    expect(issueOf(() => validate("stranger", []))).toBe("unknownVoter");
  });

  it("parses the ballot shape with Zod", () => {
    expect(
      ballotSchema.safeParse([{ targetId: "bilal", guessedRole: "romeo" }])
        .success,
    ).toBe(true);
    expect(
      ballotSchema.safeParse([{ targetId: "bilal", guessedRole: "wizard" }])
        .success,
    ).toBe(false);
    expect(ballotSchema.safeParse("nope").success).toBe(false);
  });
});

describe("tallyVotes (§6)", () => {
  // Example of §7: Anna (Impostor), Bilal (Super-hero), Chloé (Swindler), Dylan (Serpentine).
  const roles = [
    assign("anna", "impostor"),
    assign("bilal", "superhero"),
    assign("chloe", "swindler"),
    assign("dylan", "serpentine"),
  ];

  it("counts correct and incorrect votes of each voter", () => {
    const tallies = tallyVotes(roles, [
      guess("anna", "bilal", "superhero"),
      guess("anna", "chloe", "impostor"),
      guess("anna", "dylan", "romeo"),
    ]);
    expect(tallies.get("anna")).toMatchObject({
      voted: true,
      correctGuesses: 1,
      wrongGuesses: 2,
    });
  });

  it("lists who discovered my role and who designated me Impostor", () => {
    const tallies = tallyVotes(roles, [
      guess("bilal", "anna", "impostor"),
      guess("chloe", "anna", "serpentine"),
      guess("dylan", "anna", "swindler"),
      guess("bilal", "chloe", "impostor"),
      guess("dylan", "chloe", "impostor"),
    ]);
    expect(tallies.get("anna")).toMatchObject({
      teammates: 3,
      discoveredBy: ["bilal"],
      notDiscoveredBy: ["chloe", "dylan"],
      designatedImpostorBy: ["bilal"],
      notDesignatedImpostorBy: ["chloe", "dylan"],
    });
    expect(tallies.get("chloe")).toMatchObject({
      discoveredBy: [],
      designatedImpostorBy: ["bilal", "dylan"],
    });
  });

  it("treats a missing ballot as neutral: no vote points, counted as not discovered", () => {
    const tallies = tallyVotes(roles, []);
    expect(tallies.get("anna")).toMatchObject({
      voted: false,
      correctGuesses: 0,
      wrongGuesses: 0,
      discoveredBy: [],
      notDiscoveredBy: ["bilal", "chloe", "dylan"],
      notDesignatedImpostorBy: ["bilal", "chloe", "dylan"],
    });
  });

  it("works team by team and ignores votes across teams or about oneself", () => {
    const duo = [
      ...roles,
      assign("emma", "impostor", "B"),
      assign("farid", "romeo", "B"),
    ];
    const tallies = tallyVotes(duo, [
      guess("emma", "anna", "impostor"),
      guess("anna", "anna", "impostor"),
      guess("emma", "farid", "romeo"),
      guess("ghost", "anna", "impostor"),
    ]);
    expect(tallies.get("anna")).toMatchObject({
      teammates: 3,
      discoveredBy: [],
      voted: false,
    });
    expect(tallies.get("emma")).toMatchObject({
      teammates: 1,
      correctGuesses: 1,
      wrongGuesses: 0,
    });
    expect(tallies.get("farid")).toMatchObject({ discoveredBy: ["emma"] });
  });
});

describe("isRuleRespected (option « consignes votées », §7)", () => {
  const roles = [
    assign("romeo", "romeo"),
    assign("b", "impostor"),
    assign("c", "superhero"),
    assign("d", "serpentine"),
    assign("x", "impostor", "B"),
  ];
  const check = (voterId: string, respected: boolean) => ({
    voterId,
    targetId: "romeo",
    respected,
  });

  it("is respected when the majority says yes", () => {
    expect(
      isRuleRespected("romeo", roles, [
        check("b", true),
        check("c", true),
        check("d", false),
      ]),
    ).toBe(true);
  });

  it("is not respected when the majority says no", () => {
    expect(
      isRuleRespected("romeo", roles, [
        check("b", false),
        check("c", false),
        check("d", true),
      ]),
    ).toBe(false);
  });

  it("is respected on a tie", () => {
    expect(
      isRuleRespected("romeo", roles, [check("b", true), check("c", false)]),
    ).toBe(true);
  });

  it("is respected when nobody voted", () => {
    expect(isRuleRespected("romeo", roles, [])).toBe(true);
  });

  it("ignores the player's own vote, other teams, and duplicate votes (last one wins)", () => {
    expect(
      isRuleRespected("romeo", roles, [
        check("romeo", true),
        check("x", true),
        check("b", true),
        check("b", false),
      ]),
    ).toBe(false);
  });

  it("is respected for an unknown player", () => {
    expect(isRuleRespected("nobody", roles, [])).toBe(true);
  });
});

describe("validateRuleChecks (option « consignes votées », §7)", () => {
  // Anna guessed Bilal as Roméo, Chloé as Droïde and Dylan as Bavard (the
  // Bavard ticks his own words: no question about him).
  const guesses = [
    guess("anna", "bilal", "romeo"),
    guess("anna", "chloe", "droid"),
    guess("anna", "dylan", "chatterbox"),
  ];
  const yes = (targetId: string, respected = true) => ({
    targetId,
    respected,
  });
  const run = (checks: { targetId: string; respected: boolean }[], enabled = true) =>
    validateRuleChecks({ voterId: "anna", guesses, checks, enabled });

  it("asks exactly one yes/no for each teammate guessed as Roméo or Droïde", () => {
    expect(run([yes("bilal"), yes("chloe", false)])).toEqual([
      { voterId: "anna", targetId: "bilal", respected: true },
      { voterId: "anna", targetId: "chloe", respected: false },
    ]);
  });

  it("refuses a missing answer", () => {
    expect(issueOf(() => run([yes("bilal")]))).toBe("missingRuleCheck");
  });

  it("refuses an answer about a teammate guessed with another role, the Bavard included", () => {
    expect(issueOf(() => run([yes("bilal"), yes("chloe"), yes("dylan")]))).toBe(
      "unexpectedRuleCheck",
    );
  });

  it("refuses two answers about the same teammate", () => {
    expect(
      issueOf(() => run([yes("bilal"), yes("bilal"), yes("chloe")])),
    ).toBe("duplicateRuleCheck");
  });

  it("asks nothing when the option is off", () => {
    expect(run([], false)).toEqual([]);
    expect(issueOf(() => run([yes("bilal")], false))).toBe(
      "unexpectedRuleCheck",
    );
  });

  it("parses the answers shape with Zod", () => {
    expect(ruleCheckBallotSchema.safeParse([yes("bilal")]).success).toBe(true);
    expect(
      ruleCheckBallotSchema.safeParse([{ targetId: "bilal", respected: "oui" }])
        .success,
    ).toBe(false);
  });
});

describe("countedRuleChecks (option « consignes votées », §7)", () => {
  const roles = [
    assign("romeo", "romeo"),
    assign("b", "impostor"),
    assign("c", "superhero"),
  ];
  const check = (voterId: string) => ({
    voterId,
    targetId: "romeo",
    respected: false,
  });

  it("keeps only answers of voters who guessed the target's real role", () => {
    const checks = [check("b"), check("c")];
    expect(
      countedRuleChecks(
        roles,
        [guess("b", "romeo", "romeo"), guess("c", "romeo", "droid")],
        checks,
      ),
    ).toEqual([check("b")]);
  });

  it("drops answers without a matching guess", () => {
    expect(countedRuleChecks(roles, [], [check("b")])).toEqual([]);
  });
});
