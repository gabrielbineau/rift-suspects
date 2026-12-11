import { describe, expect, it } from "vitest";
import { MissingTeamResultError } from "../errors";
import { parseScoreBreakdown, scoreRound } from "../scoring";
import { DEFAULT_SETTINGS, parseSettings } from "../settings";
import type {
  GameOutcome,
  ChatterboxWords,
  PlayerStats,
  RoleAssignment,
  RoleGuess,
  RoleId,
  RoomSettings,
  RoundScore,
  RuleCheck,
  ScoreLineKey,
  SecretInfo,
} from "../types";

// ---------- helpers ----------

/** Team A of 4: "me" (the role under test) and 3 teammates t1, t2, t3. */
function teamWith(
  myRole: RoleId,
  secret: SecretInfo | null = null,
): RoleAssignment[] {
  const fillers = (
    ["impostor", "superhero", "serpentine", "swindler"] as RoleId[]
  )
    .filter((r) => r !== myRole)
    .slice(0, 3);
  return [
    { playerId: "me", team: "A", role: myRole, secret },
    ...fillers.map((role, i): RoleAssignment => ({
      playerId: `t${i + 1}`,
      team: "A",
      role,
      secret: null,
    })),
  ];
}

const g = (
  voterId: string,
  targetId: string,
  guessedRole: RoleId,
): RoleGuess => ({
  voterId,
  targetId,
  guessedRole,
});

const st = (
  playerId: string,
  kills = 0,
  deaths = 0,
  assists = 0,
  damage = 0,
): PlayerStats => ({ playerId, kills, deaths, assists, damage });

/** Stats where "me" leads nothing: each teammate has 1 in every stat. */
const meLeadsNothing = [
  st("me"),
  st("t1", 1, 1, 1, 1),
  st("t2", 1, 1, 1, 1),
  st("t3"),
];

function scoreOf(
  roles: RoleAssignment[],
  opts: {
    guesses?: RoleGuess[];
    outcome?: GameOutcome;
    durationSeconds?: number;
    stats?: PlayerStats[];
    settings?: RoomSettings;
    ruleChecks?: RuleCheck[];
    chatterboxWords?: ChatterboxWords[];
  } = {},
): RoundScore {
  const scores = scoreRound(
    roles,
    opts.guesses ?? [],
    [
      {
        team: "A",
        outcome: opts.outcome ?? "win",
        durationSeconds: opts.durationSeconds ?? 1500,
      },
    ],
    opts.stats ?? meLeadsNothing,
    opts.settings ?? DEFAULT_SETTINGS,
    opts.ruleChecks,
    opts.chatterboxWords,
  );
  return scores.find((s) => s.playerId === "me") as RoundScore;
}

/** Points of one breakdown line (0 when the line is absent). */
const pts = (score: RoundScore, key: ScoreLineKey) =>
  score.breakdown.find((l) => l.key === key)?.points ?? 0;
const has = (score: RoundScore, key: ScoreLineKey) =>
  score.breakdown.some((l) => l.key === key);

// ---------- universal rules ----------

describe("universal rules (§7)", () => {
  it("+1 per correct vote", () => {
    const roles = teamWith("romeo");
    const score = scoreOf(roles, {
      guesses: [
        g("me", "t1", "impostor"),
        g("me", "t2", "superhero"),
        g("me", "t3", "romeo"),
      ],
    });
    expect(score.breakdown.find((l) => l.key === "correctGuess")).toEqual({
      key: "correctGuess",
      count: 2,
      pointsEach: 1,
      points: 2,
    });
  });

  it("−1 per incorrect vote", () => {
    const roles = teamWith("romeo");
    const score = scoreOf(roles, {
      guesses: [
        g("me", "t1", "impostor"),
        g("me", "t2", "superhero"),
        g("me", "t3", "romeo"),
      ],
    });
    expect(pts(score, "wrongGuess")).toBe(-1);
  });

  it("−1 per teammate who discovered my role", () => {
    const score = scoreOf(teamWith("romeo"), {
      guesses: [g("t1", "me", "romeo"), g("t2", "me", "romeo")],
    });
    expect(pts(score, "discovered")).toBe(-2);
  });

  it("+1 per teammate who did not discover my role", () => {
    const score = scoreOf(teamWith("romeo"), {
      guesses: [g("t1", "me", "romeo"), g("t2", "me", "droid")],
    });
    expect(pts(score, "undiscovered")).toBe(2);
  });

  it("the Super-héros has no malus when discovered, but keeps the +1 of the others", () => {
    const score = scoreOf(teamWith("superhero"), {
      guesses: [
        g("t1", "me", "superhero"),
        g("t2", "me", "superhero"),
        g("t3", "me", "droid"),
      ],
    });
    expect(has(score, "discovered")).toBe(false);
    expect(pts(score, "undiscovered")).toBe(1);
  });

  it("a missing ballot is neutral: no vote points for the voter, 'not discovered' for the others", () => {
    const score = scoreOf(teamWith("romeo"));
    expect(has(score, "correctGuess")).toBe(false);
    expect(has(score, "wrongGuess")).toBe(false);
    expect(pts(score, "undiscovered")).toBe(3);
  });
});

// ---------- role rules ----------

describe("Imposteur (§7)", () => {
  it("−3 on a win", () => {
    expect(pts(scoreOf(teamWith("impostor"), { outcome: "win" }), "win")).toBe(
      -3,
    );
  });

  it("+2 on a loss", () => {
    expect(
      pts(scoreOf(teamWith("impostor"), { outcome: "loss" }), "loss"),
    ).toBe(2);
  });

  it("+1 per teammate who did not designate them Impostor, on top of the universal +1", () => {
    const score = scoreOf(teamWith("impostor"), {
      guesses: [
        g("t1", "me", "impostor"),
        g("t2", "me", "romeo"),
        g("t3", "me", "droid"),
      ],
    });
    expect(pts(score, "notDesignatedImpostor")).toBe(2);
    expect(pts(score, "undiscovered")).toBe(2);
    expect(pts(score, "discovered")).toBe(-1);
  });
});

describe("Super-héros (§7)", () => {
  it("+2 on a win", () => {
    expect(pts(scoreOf(teamWith("superhero"), { outcome: "win" }), "win")).toBe(
      2,
    );
  });

  it("−3 on a loss", () => {
    expect(
      pts(scoreOf(teamWith("superhero"), { outcome: "loss" }), "loss"),
    ).toBe(-3);
  });

  it("+1 most damage of the team", () => {
    const score = scoreOf(teamWith("superhero"), {
      stats: [st("me", 0, 0, 0, 50000), st("t1", 9, 9, 9, 100)],
    });
    expect(pts(score, "topDamage")).toBe(1);
    expect(has(score, "topKills")).toBe(false);
  });

  it("+1 most assists of the team", () => {
    const score = scoreOf(teamWith("superhero"), {
      stats: [st("me", 0, 0, 20, 0), st("t1", 9, 9, 9, 100)],
    });
    expect(pts(score, "topAssists")).toBe(1);
  });

  it("+1 most kills of the team", () => {
    const score = scoreOf(teamWith("superhero"), {
      stats: [st("me", 15, 0, 0, 0), st("t1", 9, 9, 9, 100)],
    });
    expect(pts(score, "topKills")).toBe(1);
  });

  it("the three bonuses add up, ties included", () => {
    const score = scoreOf(teamWith("superhero"), {
      stats: [st("me", 9, 0, 9, 100), st("t1", 9, 9, 9, 100)],
    });
    expect(
      pts(score, "topKills") +
        pts(score, "topAssists") +
        pts(score, "topDamage"),
    ).toBe(3);
  });
});

describe("Serpentin (§7)", () => {
  it("+2 on a win", () => {
    expect(
      pts(scoreOf(teamWith("serpentine"), { outcome: "win" }), "win"),
    ).toBe(2);
  });

  it("−2 on a loss", () => {
    expect(
      pts(scoreOf(teamWith("serpentine"), { outcome: "loss" }), "loss"),
    ).toBe(-2);
  });

  it("+1 most damage of the team", () => {
    const score = scoreOf(teamWith("serpentine"), {
      stats: [st("me", 0, 0, 0, 40000), st("t1", 1, 9, 1, 10)],
    });
    expect(pts(score, "topDamage")).toBe(1);
    expect(has(score, "topDeaths")).toBe(false);
  });

  it("+1 most deaths of the team", () => {
    const score = scoreOf(teamWith("serpentine"), {
      stats: [st("me", 0, 12, 0, 0), st("t1", 1, 9, 1, 10)],
    });
    expect(pts(score, "topDeaths")).toBe(1);
  });

  it("gets no kill or assist bonus", () => {
    const score = scoreOf(teamWith("serpentine"), {
      stats: [st("me", 20, 0, 20, 0), st("t1", 1, 9, 1, 10)],
    });
    expect(has(score, "topKills")).toBe(false);
    expect(has(score, "topAssists")).toBe(false);
  });
});

describe("Double-face (§7)", () => {
  const twoFace = (startMode: "ally" | "impostor") =>
    teamWith("twoFace", { kind: "twoFace", startMode });

  it("+2 'good timing': final mode ally and a win", () => {
    // 30:12 → 4 switches → ends as it started.
    const score = scoreOf(twoFace("ally"), {
      outcome: "win",
      durationSeconds: 30 * 60 + 12,
    });
    expect(pts(score, "goodTiming")).toBe(2);
  });

  it("+2 'good timing': final mode impostor and a loss", () => {
    // 22:00 → 3 switches → ally becomes impostor.
    const score = scoreOf(twoFace("ally"), {
      outcome: "loss",
      durationSeconds: 22 * 60,
    });
    expect(pts(score, "goodTiming")).toBe(2);
  });

  it("0 otherwise, and no win/loss points", () => {
    const score = scoreOf(twoFace("impostor"), {
      outcome: "win",
      durationSeconds: 30 * 60 + 12,
    });
    expect(has(score, "goodTiming")).toBe(false);
    expect(has(score, "win")).toBe(false);
    expect(has(score, "loss")).toBe(false);

    const loss = scoreOf(twoFace("ally"), {
      outcome: "loss",
      durationSeconds: 30 * 60 + 12,
    });
    expect(has(loss, "goodTiming")).toBe(false);
  });

  it("uses the host's switch interval for the final mode", () => {
    // 22:00 → 4 switches every 5 min (ally stays ally), but 3 every 7 min.
    const fiveMinutes = parseSettings({ twoFaceSwitchMinutes: 5 });
    const win = scoreOf(twoFace("ally"), {
      outcome: "win",
      durationSeconds: 22 * 60,
      settings: fiveMinutes,
    });
    expect(pts(win, "goodTiming")).toBe(2);
    const withDefault = scoreOf(twoFace("ally"), {
      outcome: "win",
      durationSeconds: 22 * 60,
    });
    expect(has(withDefault, "goodTiming")).toBe(false);
  });

  it("needs its starting mode", () => {
    expect(() => scoreOf(teamWith("twoFace"))).toThrow(TypeError);
  });
});

describe.each([
  ["romeo", 2, -2],
  ["droid", 2, -2],
] as const)("%s (§7)", (role, win, loss) => {
  it(`+${win} on a win`, () => {
    expect(pts(scoreOf(teamWith(role), { outcome: "win" }), "win")).toBe(win);
  });

  it(`${loss} on a loss`, () => {
    expect(pts(scoreOf(teamWith(role), { outcome: "loss" }), "loss")).toBe(
      loss,
    );
  });

  it("+1 rule respected, granted by default", () => {
    expect(pts(scoreOf(teamWith(role)), "ruleRespected")).toBe(1);
  });

  it("with the 'voted rules' option, +1 only if the team majority says yes (tie = yes)", () => {
    const settings = { ...DEFAULT_SETTINGS, votedRuleChecks: true };
    const check = (voterId: string, respected: boolean) => ({
      voterId,
      targetId: "me",
      respected,
    });
    // The question is only asked to teammates who guessed the role right.
    const guesses = ["t1", "t2", "t3"].map((t) => g(t, "me", role));
    const no = scoreOf(teamWith(role), {
      settings,
      guesses,
      ruleChecks: [check("t1", false), check("t2", false), check("t3", true)],
    });
    expect(has(no, "ruleRespected")).toBe(false);

    const tie = scoreOf(teamWith(role), {
      settings,
      guesses,
      ruleChecks: [check("t1", false), check("t2", true)],
    });
    expect(pts(tie, "ruleRespected")).toBe(1);
  });

  it("with the 'voted rules' option, ignores answers of teammates who guessed another role", () => {
    const settings = { ...DEFAULT_SETTINGS, votedRuleChecks: true };
    const other = role === "romeo" ? "droid" : "romeo";
    const score = scoreOf(teamWith(role), {
      settings,
      guesses: [g("t1", "me", other), g("t2", "me", other)],
      ruleChecks: [
        { voterId: "t1", targetId: "me", respected: false },
        { voterId: "t2", targetId: "me", respected: false },
      ],
    });
    // Nobody who guessed right answered: the rule is granted.
    expect(pts(score, "ruleRespected")).toBe(1);
  });
});

describe("Bavard (§7)", () => {
  const bavard = () =>
    teamWith("chatterbox", { kind: "chatterbox", word: "aubergine" });
  const words = (said: number, received: number): ChatterboxWords[] => [
    { playerId: "me", said, received },
  ];

  it("+2 on a win, −2 on a loss", () => {
    expect(pts(scoreOf(bavard(), { outcome: "win" }), "win")).toBe(2);
    expect(pts(scoreOf(bavard(), { outcome: "loss" }), "loss")).toBe(-2);
  });

  it.each([
    [0, 4, "wordsUnder25", -2],
    [1, 4, "wordsUnder50", -1],
    [2, 4, "wordsOver50", 1],
    [3, 4, "wordsOver50", 1],
    [4, 5, "wordsOver75", 2],
  ] as const)(
    "not spotted, %i/%i words placed → %s (%i)",
    (said, received, key, points) => {
      const score = scoreOf(bavard(), {
        chatterboxWords: words(said, received),
      });
      expect(pts(score, key)).toBe(points);
      expect(score.breakdown.find((l) => l.key === key)?.words).toEqual({
        said,
        received,
      });
    },
  );

  it("spotted by at least one teammate: no bonus nor malus for the words", () => {
    const score = scoreOf(bavard(), {
      guesses: [g("t1", "me", "chatterbox")],
      chatterboxWords: words(0, 4),
    });
    for (const key of [
      "wordsUnder25",
      "wordsUnder50",
      "wordsOver50",
      "wordsOver75",
    ] as const)
      expect(has(score, key)).toBe(false);
    // Win/loss and the universal rules still apply.
    expect(pts(score, "win")).toBe(2);
    expect(pts(score, "discovered")).toBe(-1);
  });

  it("a teammate who guessed another role does not count as spotting", () => {
    const score = scoreOf(bavard(), {
      guesses: [g("t1", "me", "droid")],
      chatterboxWords: words(4, 4),
    });
    expect(pts(score, "wordsOver75")).toBe(2);
  });

  it("no word line when no word was received", () => {
    const score = scoreOf(bavard(), { chatterboxWords: words(0, 0) });
    expect(score.breakdown.some((l) => l.key.startsWith("words"))).toBe(false);
    expect(
      scoreOf(bavard()).breakdown.some((l) => l.key.startsWith("words")),
    ).toBe(false);
  });

  it("has no voted rule any more", () => {
    const settings = { ...DEFAULT_SETTINGS, votedRuleChecks: true };
    const score = scoreOf(bavard(), {
      settings,
      chatterboxWords: words(2, 4),
    });
    expect(has(score, "ruleRespected")).toBe(false);
  });

  it("uses the host's scale for the words", () => {
    const settings = parseSettings({
      scoring: { chatterbox: { wordsOver75: 5 } },
    });
    const score = scoreOf(bavard(), {
      settings,
      chatterboxWords: words(5, 5),
    });
    expect(pts(score, "wordsOver75")).toBe(5);
  });
});

describe("Escroc (§7)", () => {
  it("+2 on a win", () => {
    expect(pts(scoreOf(teamWith("swindler"), { outcome: "win" }), "win")).toBe(
      2,
    );
  });

  it("−3 on a loss", () => {
    expect(
      pts(scoreOf(teamWith("swindler"), { outcome: "loss" }), "loss"),
    ).toBe(-3);
  });

  it("+1 per teammate who designated them Impostor", () => {
    const score = scoreOf(teamWith("swindler"), {
      guesses: [
        g("t1", "me", "impostor"),
        g("t2", "me", "impostor"),
        g("t3", "me", "swindler"),
      ],
    });
    expect(pts(score, "designatedImpostor")).toBe(2);
    expect(pts(score, "discovered")).toBe(-1);
  });
});

describe("Oracle (§7)", () => {
  it("+2 on a win, −2 on a loss, no bonus", () => {
    const win = scoreOf(teamWith("oracle"), { outcome: "win" });
    expect(pts(win, "win")).toBe(2);
    expect(win.breakdown.map((l) => l.key)).toEqual(["undiscovered", "win"]);
    expect(pts(scoreOf(teamWith("oracle"), { outcome: "loss" }), "loss")).toBe(
      -2,
    );
  });
});

describe("Néophyte (§7)", () => {
  it("+2 on a win, −2 on a loss, no bonus", () => {
    const win = scoreOf(teamWith("neophyte"), { outcome: "win" });
    expect(pts(win, "win")).toBe(2);
    expect(win.breakdown.map((l) => l.key)).toEqual(["undiscovered", "win"]);
    const loss = scoreOf(teamWith("neophyte"), { outcome: "loss" });
    expect(pts(loss, "loss")).toBe(-2);
    expect(loss.breakdown.map((l) => l.key)).toEqual(["undiscovered", "loss"]);
  });

  it("follows the universal rules: −1 per teammate who found him", () => {
    const score = scoreOf(teamWith("neophyte"), {
      guesses: [g("t1", "me", "neophyte"), g("t2", "me", "superhero")],
    });
    expect(pts(score, "discovered")).toBe(-1);
    expect(pts(score, "undiscovered")).toBe(2);
  });

  it("uses the scale of the room settings", () => {
    const settings = parseSettings({
      scoring: { neophyte: { win: 5, loss: -7 } },
    });
    expect(pts(scoreOf(teamWith("neophyte"), { settings }), "win")).toBe(5);
    expect(
      pts(
        scoreOf(teamWith("neophyte"), { settings, outcome: "loss" }),
        "loss",
      ),
    ).toBe(-7);
  });
});

describe("Mime (§7)", () => {
  it("+2 on a win, −2 on a loss, no bonus", () => {
    const win = scoreOf(teamWith("mime"), { outcome: "win" });
    expect(pts(win, "win")).toBe(2);
    expect(win.breakdown.map((l) => l.key)).toEqual(["undiscovered", "win"]);
    const loss = scoreOf(teamWith("mime"), { outcome: "loss" });
    expect(pts(loss, "loss")).toBe(-2);
    expect(loss.breakdown.map((l) => l.key)).toEqual(["undiscovered", "loss"]);
  });

  it("gets no stat bonus, even when leading every stat", () => {
    const score = scoreOf(teamWith("mime"), {
      stats: [st("me", 20, 20, 20, 90000), st("t1", 1, 1, 1, 1)],
    });
    expect(score.breakdown.map((l) => l.key)).toEqual(["undiscovered", "win"]);
  });
});

describe("Voleur (§7)", () => {
  /** "me" has the most kills and the fewest damage of the team. */
  const thiefStats = [
    st("me", 9, 1, 0, 3000),
    st("t1", 2, 3, 4, 15000),
    st("t2", 4, 2, 6, 22000),
    st("t3", 1, 5, 2, 9000),
  ];

  it("+2 on a win", () => {
    expect(pts(scoreOf(teamWith("thief"), { outcome: "win" }), "win")).toBe(2);
  });

  it("−2 on a loss", () => {
    expect(
      pts(scoreOf(teamWith("thief"), { outcome: "loss" }), "loss"),
    ).toBe(-2);
  });

  it("+1 most kills and +1 fewest damage of the team, cumulated", () => {
    const score = scoreOf(teamWith("thief"), { stats: thiefStats });
    expect(pts(score, "topKills")).toBe(1);
    expect(pts(score, "fewestDamage")).toBe(1);
    expect(score.points).toBe(3 + 2 + 1 + 1); // undiscovered ×3, win, bonuses
  });

  it("+1 most kills only, when a teammate dealt less damage", () => {
    const score = scoreOf(teamWith("thief"), {
      stats: [st("me", 9, 0, 0, 3000), st("t1", 1, 0, 0, 500)],
    });
    expect(pts(score, "topKills")).toBe(1);
    expect(has(score, "fewestDamage")).toBe(false);
  });

  it("+1 fewest damage only, when a teammate has more kills", () => {
    const score = scoreOf(teamWith("thief"), {
      stats: [st("me", 2, 0, 0, 3000), st("t1", 8, 0, 0, 20000)],
    });
    expect(has(score, "topKills")).toBe(false);
    expect(pts(score, "fewestDamage")).toBe(1);
  });

  it("ties count: tied for the fewest damage still gets the bonus", () => {
    const score = scoreOf(teamWith("thief"), {
      stats: [st("me", 0, 0, 0, 4000), st("t1", 3, 0, 0, 4000)],
    });
    expect(pts(score, "fewestDamage")).toBe(1);
  });

  it("gets no Serpentin bonus (most damage, most deaths)", () => {
    const score = scoreOf(teamWith("thief"), {
      stats: [st("me", 0, 15, 0, 90000), st("t1", 1, 1, 1, 10)],
    });
    expect(has(score, "topDamage")).toBe(false);
    expect(has(score, "topDeaths")).toBe(false);
    expect(has(score, "fewestDamage")).toBe(false);
  });

  it("uses the scale of the room settings", () => {
    const settings = parseSettings({
      scoring: { thief: { topKills: 3, fewestDamage: 4 } },
    });
    const score = scoreOf(teamWith("thief"), { stats: thiefStats, settings });
    expect(pts(score, "topKills")).toBe(3);
    expect(pts(score, "fewestDamage")).toBe(4);
  });
});

// ---------- example and settings ----------

describe("example of §7", () => {
  it("Anna (Impostor), team lost, designated by Bilal only, 1 good guess out of 3 → +4", () => {
    const roles: RoleAssignment[] = [
      { playerId: "anna", team: "A", role: "impostor", secret: null },
      { playerId: "bilal", team: "A", role: "superhero", secret: null },
      { playerId: "chloe", team: "A", role: "swindler", secret: null },
      { playerId: "dylan", team: "A", role: "serpentine", secret: null },
    ];
    const guesses = [
      g("anna", "bilal", "superhero"),
      g("anna", "chloe", "impostor"),
      g("anna", "dylan", "romeo"),
      g("bilal", "anna", "impostor"),
      g("chloe", "anna", "serpentine"),
      g("dylan", "anna", "swindler"),
    ];
    const scores = scoreRound(
      roles,
      guesses,
      [{ team: "A", outcome: "loss", durationSeconds: 1800 }],
      [],
      DEFAULT_SETTINGS,
    );
    const anna = scores.find((s) => s.playerId === "anna") as RoundScore;
    expect(anna.breakdown).toEqual([
      { key: "correctGuess", count: 1, pointsEach: 1, points: 1 },
      { key: "wrongGuess", count: 2, pointsEach: -1, points: -2 },
      { key: "discovered", count: 1, pointsEach: -1, points: -1 },
      { key: "undiscovered", count: 2, pointsEach: 1, points: 2 },
      { key: "loss", count: 1, pointsEach: 2, points: 2 },
      { key: "notDesignatedImpostor", count: 2, pointsEach: 1, points: 2 },
    ]);
    expect(anna.points).toBe(4);
  });
});

describe("scoreRound", () => {
  it("reads every point value from the settings", () => {
    const settings = parseSettings({
      scoring: { universal: { undiscovered: 3 }, impostor: { loss: 10 } },
    });
    const score = scoreOf(teamWith("impostor"), { outcome: "loss", settings });
    expect(pts(score, "undiscovered")).toBe(9);
    expect(pts(score, "loss")).toBe(10);
    expect(score.points).toBe(9 + 10 + 3);
  });

  it("scores every player, the total being the sum of the breakdown", () => {
    const roles = teamWith("romeo");
    const scores = scoreRound(
      roles,
      [],
      [{ team: "A", outcome: "win", durationSeconds: 1200 }],
      [],
      DEFAULT_SETTINGS,
    );
    expect(scores.map((s) => s.playerId)).toEqual(["me", "t1", "t2", "t3"]);
    for (const s of scores) {
      expect(s.points).toBe(s.breakdown.reduce((sum, l) => sum + l.points, 0));
    }
  });

  it("throws a typed error when a team has no result", () => {
    expect(() =>
      scoreRound(teamWith("romeo"), [], [], [], DEFAULT_SETTINGS),
    ).toThrow(MissingTeamResultError);
  });
});

describe("parseScoreBreakdown", () => {
  it("reads back a stored breakdown", () => {
    const { breakdown } = scoreOf(teamWith("impostor"), { outcome: "loss" });
    expect(parseScoreBreakdown(JSON.parse(JSON.stringify(breakdown)))).toEqual(
      breakdown,
    );
  });

  it("returns an empty list for malformed data", () => {
    expect(parseScoreBreakdown(null)).toEqual([]);
    expect(parseScoreBreakdown([{ key: "nope", count: 1 }])).toEqual([]);
  });
});
