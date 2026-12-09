"use server";

import { z } from "zod";
import {
  activeRolesOf,
  ballotSchema,
  fillMissingStats,
  isPhaseOver,
  missingTeamResults,
  nextPhase,
  parseSecretInfo,
  resultsToSave,
  ROLE_IDS,
  ruleCheckBallotSchema,
  scoreRound,
  statsInputSchema,
  TEAM_IDS,
  teamResultInputSchema,
  validateBallot,
  validateRuleChecks,
  type ChatterboxWords,
  type RoleAssignment,
  type TeamResult,
} from "@/lib/game";
import {
  ActionError,
  runAction,
  type ActionResult,
} from "@/lib/server/action-result";
import {
  requireHost,
  requireMember,
  type AdminClient,
  type RoomAccess,
} from "@/lib/server/room-access";
import {
  commitRoomState,
  currentRound,
  requirePhase,
  roomSettings,
  roundState,
  transition,
  updateRoundPhase,
} from "@/lib/server/room-state";

type Room = RoomAccess["room"];

const roleSchema = z.enum(ROLE_IDS);
const teamSchema = z.enum(TEAM_IDS);
const outcomeSchema = z.enum(["win", "loss"]);

/** A client whose clock is up to this much ahead may still end a timed phase. */
const TIMER_TOLERANCE_MS = 2000;

// ---------------------------------------------------------------------------
// STATS
// ---------------------------------------------------------------------------

const submitStatsSchema = statsInputSchema.extend({
  /** Another player's stats: host only (corrections). Defaults to the caller. */
  playerId: z.uuid().optional(),
});

const wordSaidSchema = z.object({
  wordId: z.uuid(),
  said: z.boolean(),
});

/**
 * STATS: the Bavard ticks (or unticks) a word he placed during the game
 * (REGLES.md §7). Only his own words already received, and only in STATS.
 */
export async function setWordSaid(
  roomCode: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = wordSaidSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const { admin, room, player } = await requireMember(roomCode);
    requirePhase(room, "STATS");
    const round = await currentRound(admin, room);

    const { data, error } = await admin
      .from("chatterbox_words")
      .update({ said: parsed.data.said })
      .eq("id", parsed.data.wordId)
      .eq("round_id", round.id)
      .eq("player_id", player.id)
      .lte("sent_at", new Date().toISOString())
      .select("id");
    if (error) throw error;
    if (!data || data.length === 0) throw new ActionError("INVALID_INPUT");
  });
}

/** STATS: a player enters their own stats, or the host corrects anyone's. */
export async function submitStats(
  roomCode: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = submitStatsSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const { admin, room, player, userId } = await requireMember(roomCode);
    requirePhase(room, "STATS");

    const { playerId = player.id, ...stats } = parsed.data;
    if (playerId !== player.id) {
      if (room.host_id !== userId) throw new ActionError("NOT_HOST");
      const { data: target, error } = await admin
        .from("players")
        .select("id")
        .eq("id", playerId)
        .eq("room_id", room.id)
        .maybeSingle();
      if (error) throw error;
      if (!target) throw new ActionError("PLAYER_NOT_FOUND");
    }

    const round = await currentRound(admin, room);
    const { error } = await admin
      .from("player_stats")
      .upsert({ round_id: round.id, player_id: playerId, ...stats });
    if (error) throw error;
  });
}

const saveTeamResultSchema = teamResultInputSchema.extend({
  /** 2 teams in the same game: the other team gets the opposite outcome. */
  sameGame: z.boolean(),
});

/** Host only, STATS: a team's outcome and game duration (REGLES.md §5). */
export async function saveTeamResult(
  roomCode: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = saveTeamResultSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const { admin, room } = await requireHost(roomCode);
    requirePhase(room, "STATS");
    const settings = roomSettings(room);
    const { sameGame, ...result } = parsed.data;
    if (settings.format === "single" && result.team !== "A")
      throw new ActionError("WRONG_FORMAT");

    const round = await currentRound(admin, room);
    const { error } = await admin.from("round_teams").upsert(
      resultsToSave(result, settings.format, sameGame).map((r) => ({
        round_id: round.id,
        team: r.team,
        result: r.outcome,
        duration_seconds: r.durationSeconds,
      })),
    );
    if (error) throw error;
  });
}

/**
 * Host only, STATS → VOTING. Needs every team's result; players who entered
 * no stats get 0 everywhere (REGLES.md §5).
 */
export async function validateStats(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireHost(roomCode);
    requirePhase(room, "STATS");
    const settings = roomSettings(room);
    const round = await currentRound(admin, room);

    const { data: teams, error: teamsError } = await admin
      .from("round_teams")
      .select("team, result, duration_seconds")
      .eq("round_id", round.id);
    if (teamsError) throw teamsError;
    const drafts = teams.map((t) => ({
      team: teamSchema.parse(t.team),
      outcome: t.result === null ? null : outcomeSchema.parse(t.result),
      durationSeconds: t.duration_seconds,
    }));
    if (missingTeamResults(settings.format, drafts).length > 0)
      throw new ActionError("RESULTS_MISSING");

    const { data: roles, error: rolesError } = await admin
      .from("round_roles")
      .select("player_id")
      .eq("round_id", round.id);
    if (rolesError) throw rolesError;
    const { data: stats, error: statsError } = await admin
      .from("player_stats")
      .select("player_id")
      .eq("round_id", round.id);
    if (statsError) throw statsError;
    const entered = new Set(stats.map((s) => s.player_id));
    const missing = roles.filter((r) => !entered.has(r.player_id));
    if (missing.length > 0) {
      // Same keys on every row: PostgREST sends missing keys as NULL.
      const { error } = await admin.from("player_stats").upsert(
        missing.map((r) => ({
          round_id: round.id,
          player_id: r.player_id,
          kills: 0,
          deaths: 0,
          assists: 0,
          damage: 0,
        })),
        { ignoreDuplicates: true },
      );
      if (error) throw error;
    }

    await transition(admin, room, "VALIDATE_STATS");
    const { error: validateError } = await admin
      .from("player_stats")
      .update({ validated_by_host: true })
      .eq("round_id", round.id);
    if (validateError) throw validateError;
  });
}

// ---------------------------------------------------------------------------
// VOTING
// ---------------------------------------------------------------------------

const submitVoteSchema = z.object({
  ballot: ballotSchema,
  ruleChecks: ruleCheckBallotSchema.default([]),
});

/**
 * VOTING: the caller's full ballot, locked once sent (REGLES.md §6). When
 * every player of the round has voted, the round moves on to SCORING.
 */
export async function submitVote(
  roomCode: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = submitVoteSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const { admin, room, player } = await requireMember(roomCode);
    requirePhase(room, "VOTING");
    const settings = roomSettings(room);
    const round = await currentRound(admin, room);

    const { data: players, error: playersError } = await admin
      .from("players")
      .select("id, team")
      .eq("room_id", room.id);
    if (playersError) throw playersError;

    // Throws InvalidVoteError for an incomplete or invalid ballot.
    const guesses = validateBallot({
      voterId: player.id,
      ballot: parsed.data.ballot,
      members: players.map((p) => ({
        playerId: p.id,
        team: teamSchema.parse(p.team),
      })),
      activeRoles: activeRolesOf(settings),
    });
    const checks = validateRuleChecks({
      voterId: player.id,
      guesses,
      checks: parsed.data.ruleChecks,
      enabled: settings.votedRuleChecks,
    });

    // One statement: a second ballot of the same voter conflicts on the key.
    const { error: guessesError } = await admin.from("role_guesses").insert(
      guesses.map((g) => ({
        round_id: round.id,
        voter_id: g.voterId,
        target_id: g.targetId,
        guessed_role: g.guessedRole,
      })),
    );
    if (guessesError) {
      if (guessesError.code === "23505") throw new ActionError("ALREADY_VOTED");
      throw guessesError;
    }
    try {
      if (checks.length > 0) {
        const { error } = await admin.from("rule_checks").insert(
          checks.map((c) => ({
            round_id: round.id,
            voter_id: c.voterId,
            target_id: c.targetId,
            respected: c.respected,
          })),
        );
        if (error) throw error;
      }
      // Public progress: who has voted, never what.
      const { error } = await admin
        .from("round_progress")
        .upsert(
          { round_id: round.id, player_id: player.id, step: "VOTING" },
          { ignoreDuplicates: true },
        );
      if (error) throw error;
    } catch (error) {
      await admin
        .from("role_guesses")
        .delete()
        .eq("round_id", round.id)
        .eq("voter_id", player.id);
      await admin
        .from("rule_checks")
        .delete()
        .eq("round_id", round.id)
        .eq("voter_id", player.id);
      throw error;
    }

    const { count, error: countError } = await admin
      .from("round_progress")
      .select("player_id", { count: "exact", head: true })
      .eq("round_id", round.id)
      .eq("step", "VOTING");
    if (countError) throw countError;
    const { count: total, error: totalError } = await admin
      .from("round_roles")
      .select("player_id", { count: "exact", head: true })
      .eq("round_id", round.id);
    if (totalError) throw totalError;
    if (count !== null && total !== null && count >= total)
      await finishVoting(admin, room, round.id);
  });
}

/**
 * VOTING → SCORING: scores the round with the engine, stores the scores and
 * the players' totals, then moves on. Inserting the scores is the lock: if
 * they already exist, another caller is finishing the vote and we stop.
 */
/** Words received and ticked as placed, per Bavard. */
function chatterboxWordCounts(
  rows: readonly { player_id: string; said: boolean }[],
): ChatterboxWords[] {
  const counts = new Map<string, ChatterboxWords>();
  for (const row of rows) {
    const c = counts.get(row.player_id) ?? {
      playerId: row.player_id,
      received: 0,
      said: 0,
    };
    c.received += 1;
    if (row.said) c.said += 1;
    counts.set(row.player_id, c);
  }
  return [...counts.values()];
}

async function finishVoting(
  admin: AdminClient,
  room: Room,
  roundId: string,
): Promise<void> {
  const settings = roomSettings(room);
  const next = nextPhase(roundState(room, settings), "END_VOTING");

  const [players, roles, guesses, checks, teams, stats, words] =
    await Promise.all([
      admin.from("players").select("id, team").eq("room_id", room.id),
      admin
        .from("round_roles")
        .select("player_id, role, secret")
        .eq("round_id", roundId),
      admin
        .from("role_guesses")
        .select("voter_id, target_id, guessed_role")
        .eq("round_id", roundId),
      admin
        .from("rule_checks")
        .select("voter_id, target_id, respected")
        .eq("round_id", roundId),
      admin
        .from("round_teams")
        .select("team, result, duration_seconds")
        .eq("round_id", roundId),
      admin
        .from("player_stats")
        .select("player_id, kills, deaths, assists, damage")
        .eq("round_id", roundId),
      // Words received during the game (later ones were dropped at its end).
      admin
        .from("chatterbox_words")
        .select("player_id, said")
        .eq("round_id", roundId)
        .lte("sent_at", new Date().toISOString()),
    ]);
  for (const r of [players, roles, guesses, checks, teams, stats, words])
    if (r.error) throw r.error;

  const teamOf = new Map(
    (players.data ?? []).map((p) => [p.id, teamSchema.parse(p.team)]),
  );
  // Players who left mid-round are gone (cascade): only score those still here.
  const assignments: RoleAssignment[] = (roles.data ?? []).flatMap((r) => {
    const team = teamOf.get(r.player_id);
    return team
      ? [
          {
            playerId: r.player_id,
            team,
            role: roleSchema.parse(r.role),
            secret: parseSecretInfo(r.secret),
          },
        ]
      : [];
  });
  const results: TeamResult[] = (teams.data ?? []).flatMap((t) =>
    t.result === null || t.duration_seconds === null
      ? []
      : [
          {
            team: teamSchema.parse(t.team),
            outcome: outcomeSchema.parse(t.result),
            durationSeconds: t.duration_seconds,
          },
        ],
  );
  const scores = scoreRound(
    assignments,
    (guesses.data ?? []).map((g) => ({
      voterId: g.voter_id,
      targetId: g.target_id,
      guessedRole: roleSchema.parse(g.guessed_role),
    })),
    results,
    fillMissingStats(
      assignments.map((a) => a.playerId),
      (stats.data ?? []).map((s) => ({ playerId: s.player_id, ...s })),
    ),
    settings,
    (checks.data ?? []).map((c) => ({
      voterId: c.voter_id,
      targetId: c.target_id,
      respected: c.respected,
    })),
    chatterboxWordCounts(words.data ?? []),
  );

  const { error: scoresError } = await admin.from("round_scores").insert(
    scores.map((s) => ({
      round_id: roundId,
      player_id: s.playerId,
      role: s.role,
      points: s.points,
      breakdown: s.breakdown.map((l) => ({ ...l })),
    })),
  );
  if (scoresError) {
    if (scoresError.code === "23505") return;
    throw scoresError;
  }

  try {
    // Totals are recomputed from every stored round score: idempotent.
    const ids = assignments.map((a) => a.playerId);
    const { data: allScores, error } = await admin
      .from("round_scores")
      .select("player_id, points")
      .in("player_id", ids);
    if (error) throw error;
    for (const id of ids) {
      const total = allScores
        .filter((s) => s.player_id === id)
        .reduce((sum, s) => sum + s.points, 0);
      const { error: totalError } = await admin
        .from("players")
        .update({ total_score: total })
        .eq("id", id);
      if (totalError) throw totalError;
    }

    // The round first: votes and scores become readable (RLS) at SCORING,
    // before clients see the room change and load them.
    await updateRoundPhase(admin, room, next, settings);
    await commitRoomState(admin, room, next);
  } catch (error) {
    // Roll back so the vote can be finished again (timer end or last ballot).
    await admin.from("round_scores").delete().eq("round_id", roundId);
    await admin.from("rounds").update({ phase: "VOTING" }).eq("id", roundId);
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Shared timers
// ---------------------------------------------------------------------------

/**
 * Any member: the VOTING timer is over. The server checks the end
 * time stored in `phase_ends_at` and moves on; calls from several clients at
 * once are harmless.
 */
export async function endTimedPhase(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireMember(roomCode);
    if (room.phase !== "VOTING") throw new ActionError("INVALID_TRANSITION");
    const round = await currentRound(admin, room);
    const endsAt = round.phase_ends_at
      ? new Date(round.phase_ends_at).getTime()
      : null;
    if (!isPhaseOver(endsAt, Date.now(), TIMER_TOLERANCE_MS))
      throw new ActionError("TOO_EARLY");

    await finishVoting(admin, room, round.id);
  });
}
