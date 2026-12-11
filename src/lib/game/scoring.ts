import { z } from "zod";
import { wordsBracket } from "./chatterbox";
import { finalMode, twoFaceSwitchSeconds } from "./double-face";
import { MissingTeamResultError } from "./errors";
import {
  leadersByTeam,
  trailersByTeam,
  type StatKey,
  type TeamLeaders,
} from "./stats";
import {
  SCORE_LINE_KEYS,
  type ChatterboxWords,
  type PlayerStats,
  type RoleAssignment,
  type RoleGuess,
  type RoomSettings,
  type RoundScore,
  type RuleCheck,
  type ScoreLine,
  type ScoreLineKey,
  type TeamResult,
} from "./types";
import {
  countedRuleChecks,
  isRuleRespected,
  tallyVotes,
  type VoteTally,
} from "./votes";

/**
 * Points of a round for every player, with a line-by-line breakdown (REGLES.md §7).
 * The point values always come from `settings.scoring`, never from this file.
 */
export function scoreRound(
  roles: readonly RoleAssignment[],
  guesses: readonly RoleGuess[],
  results: readonly TeamResult[],
  stats: readonly PlayerStats[],
  settings: RoomSettings,
  ruleChecks: readonly RuleCheck[] = [],
  chatterboxWords: readonly ChatterboxWords[] = [],
): RoundScore[] {
  const tallies = tallyVotes(roles, guesses);
  const leaders = leadersByTeam(roles, stats);
  const trailers = trailersByTeam(roles, stats);
  const checks = countedRuleChecks(roles, guesses, ruleChecks);

  return roles.map((self) => {
    const result = results.find((r) => r.team === self.team);
    if (!result) throw new MissingTeamResultError(self.team);
    const tally = tallies.get(self.playerId) as VoteTally;

    const breakdown = [
      ...universalLines(self, tally, settings),
      ...roleLines({
        self,
        tally,
        result,
        leaders: leaders[self.team],
        trailers: trailers[self.team],
        words: chatterboxWords.find((w) => w.playerId === self.playerId),
        ruleRespected:
          !settings.votedRuleChecks ||
          isRuleRespected(self.playerId, roles, checks),
        settings,
      }),
    ].filter((l): l is ScoreLine => l !== null);

    return {
      playerId: self.playerId,
      role: self.role,
      points: breakdown.reduce((sum, l) => sum + l.points, 0),
      breakdown,
    };
  });
}

function line(
  key: ScoreLineKey,
  count: number,
  pointsEach: number,
): ScoreLine | null {
  return count > 0
    ? { key, count, pointsEach, points: count * pointsEach }
    : null;
}

function universalLines(
  self: RoleAssignment,
  tally: VoteTally,
  settings: RoomSettings,
): (ScoreLine | null)[] {
  const scale = settings.scoring.universal;
  return [
    line("correctGuess", tally.correctGuesses, scale.correctGuess),
    line("wrongGuess", tally.wrongGuesses, scale.wrongGuess),
    // The Super-héros has no malus when discovered.
    self.role === "superhero"
      ? null
      : line("discovered", tally.discoveredBy.length, scale.discovered),
    line("undiscovered", tally.notDiscoveredBy.length, scale.undiscovered),
  ];
}

interface RoleContext {
  self: RoleAssignment;
  tally: VoteTally;
  result: TeamResult;
  leaders: TeamLeaders;
  /** Last of the team for each stat (the Voleur's fewest damage). */
  trailers: TeamLeaders;
  ruleRespected: boolean;
  settings: RoomSettings;
  words: ChatterboxWords | undefined;
}

function roleLines(ctx: RoleContext): (ScoreLine | null)[] {
  const {
    self,
    tally,
    result,
    leaders,
    trailers,
    ruleRespected,
    settings,
    words,
  } = ctx;
  const won = result.outcome === "win";
  const outcome = (scale: { win: number; loss: number }) =>
    won ? line("win", 1, scale.win) : line("loss", 1, scale.loss);
  const top = (key: ScoreLineKey, stat: StatKey, points: number) =>
    line(key, leaders[stat].includes(self.playerId) ? 1 : 0, points);
  const rule = (points: number) =>
    line("ruleRespected", ruleRespected ? 1 : 0, points);
  const bottom = (key: ScoreLineKey, stat: StatKey, points: number) =>
    line(key, trailers[stat].includes(self.playerId) ? 1 : 0, points);
  const s = settings.scoring;

  switch (self.role) {
    case "impostor":
      return [
        outcome(s.impostor),
        line(
          "notDesignatedImpostor",
          tally.notDesignatedImpostorBy.length,
          s.impostor.notDesignatedImpostor,
        ),
      ];
    case "superhero":
      return [
        outcome(s.superhero),
        top("topDamage", "damage", s.superhero.topDamage),
        top("topAssists", "assists", s.superhero.topAssists),
        top("topKills", "kills", s.superhero.topKills),
      ];
    case "serpentine":
      return [
        outcome(s.serpentine),
        top("topDamage", "damage", s.serpentine.topDamage),
        top("topDeaths", "deaths", s.serpentine.topDeaths),
      ];
    case "thief":
      return [
        outcome(s.thief),
        top("topKills", "kills", s.thief.topKills),
        bottom("fewestDamage", "damage", s.thief.fewestDamage),
      ];
    case "twoFace": {
      if (self.secret?.kind !== "twoFace")
        throw new TypeError(
          `Double-face ${self.playerId} has no starting mode`,
        );
      const mode = finalMode(
        self.secret.startMode,
        result.durationSeconds,
        twoFaceSwitchSeconds(settings),
      );
      const goodTiming = (mode === "ally") === won;
      return [line("goodTiming", goodTiming ? 1 : 0, s.twoFace.goodTiming)];
    }
    case "romeo":
      return [outcome(s.romeo), rule(s.romeo.ruleRespected)];
    case "droid":
      return [outcome(s.droid), rule(s.droid.ruleRespected)];
    case "chatterbox": {
      // Spotted by at least one teammate: no bonus nor malus for the words.
      const spotted = tally.discoveredBy.length > 0;
      const bracket =
        words && !spotted ? wordsBracket(words.said, words.received) : null;
      const wordsLine = bracket
        ? line(bracket, 1, s.chatterbox[bracket])
        : null;
      return [
        outcome(s.chatterbox),
        wordsLine && words
          ? {
              ...wordsLine,
              words: { said: words.said, received: words.received },
            }
          : null,
      ];
    }
    case "swindler":
      return [
        outcome(s.swindler),
        line(
          "designatedImpostor",
          tally.designatedImpostorBy.length,
          s.swindler.designatedImpostor,
        ),
      ];
    case "oracle":
      return [outcome(s.oracle)];
    case "neophyte":
      return [outcome(s.neophyte)];
    case "mime":
      return [outcome(s.mime)];
    case "bipolar":
      return [outcome(s.bipolar)];
  }
}

const scoreLineSchema = z.object({
  key: z.enum(SCORE_LINE_KEYS),
  count: z.number(),
  pointsEach: z.number(),
  points: z.number(),
  words: z.object({ said: z.number(), received: z.number() }).optional(),
}) satisfies z.ZodType<ScoreLine>;

/** Reads a stored score breakdown (jsonb). Empty when malformed. */
export function parseScoreBreakdown(input: unknown): ScoreLine[] {
  const parsed = z.array(scoreLineSchema).safeParse(input);
  return parsed.success ? parsed.data : [];
}
