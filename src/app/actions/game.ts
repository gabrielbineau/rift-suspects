"use server";

import { z } from "zod";
import {
  assignRoles,
  droidTimingFromSettings,
  gameDurationSeconds,
  nextPhase,
  scheduleDroidOrders,
  TEAM_IDS,
  teamsInPlay,
  type GameEvent,
  type Player,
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
  transitionOnce,
} from "@/lib/server/room-state";
import { secureRng } from "@/lib/server/rng";

const teamSchema = z.enum(TEAM_IDS);

/**
 * Host only. Starts the next round (from LOBBY or SCORING): assigns secret
 * roles per team with the engine, server-side, and moves to REVEAL.
 */
export async function startRound(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireHost(roomCode);
    const settings = roomSettings(room);
    const current = roundState(room, settings);
    const next = nextPhase(
      current,
      current.phase === "LOBBY" ? "START_GAME" : "NEXT_ROUND",
    );

    const { data: rows, error: playersError } = await admin
      .from("players")
      .select("id, nickname, team")
      .eq("room_id", room.id);
    if (playersError) throw playersError;
    const players: Player[] = rows.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      team: teamSchema.parse(p.team),
    }));

    // Throws a typed GameError if teams or active roles are invalid.
    const assignments = assignRoles(players, settings, secureRng);

    const { data: round, error: roundError } = await admin
      .from("rounds")
      .insert({ room_id: room.id, number: next.round, phase: next.phase })
      .select("id")
      .single();
    if (roundError) {
      // Unique (room_id, number): another start won the race.
      if (roundError.code === "23505") throw new ActionError("CONFLICT");
      throw roundError;
    }

    try {
      const { error: teamsError } = await admin.from("round_teams").insert(
        teamsInPlay(settings.format).map((team) => ({
          round_id: round.id,
          team,
        })),
      );
      if (teamsError) throw teamsError;

      const { error: rolesError } = await admin.from("round_roles").insert(
        assignments.map((a) => ({
          round_id: round.id,
          player_id: a.playerId,
          role: a.role,
          secret: a.secret,
        })),
      );
      if (rolesError) throw rolesError;

      await commitRoomState(admin, room, next);
    } catch (error) {
      // Roll back: removing the round cascades to its teams and roles.
      await admin.from("rounds").delete().eq("id", round.id);
      throw error;
    }
  });
}

/**
 * Host-driven transitions. VALIDATE_STATS and END_VOTING are not here: they
 * check or compute data and have their own actions (round-end.ts).
 */
const advanceEventSchema = z.enum([
  "END_REVEAL",
  "END_GAME",
  "FINISH",
] as const satisfies readonly GameEvent[]);

/** Host only. Applies a phase transition through the engine's state machine. */
export async function advancePhase(
  roomCode: string,
  event: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsedEvent = advanceEventSchema.safeParse(event);
    if (!parsedEvent.success) throw new ActionError("INVALID_INPUT");
    const { admin, room } = await requireHost(roomCode);
    await transition(admin, room, parsedEvent.data);
    if (parsedEvent.data === "END_GAME") {
      await dropUnsentSecrets(admin, room);
      await prefillDurations(admin, room);
    }
  });
}

/**
 * The game is over: secret events planned for later (Droïde orders) must
 * never show up, so the ones not sent yet are deleted.
 */
async function dropUnsentSecrets(
  admin: AdminClient,
  room: RoomAccess["room"],
): Promise<void> {
  const round = await currentRound(admin, room);
  const { error } = await admin
    .from("droid_orders")
    .delete()
    .eq("round_id", round.id)
    .gt("sent_at", new Date().toISOString());
  if (error) throw error;
}

/**
 * STATS starts: prefill each team's game duration with the site's clock,
 * from « Top départ » to now (REGLES.md §5). The host can correct it.
 */
async function prefillDurations(
  admin: AdminClient,
  room: RoomAccess["room"],
): Promise<void> {
  const round = await currentRound(admin, room);
  const duration = gameDurationSeconds(
    round.game_started_at ? new Date(round.game_started_at).getTime() : null,
    Date.now(),
  );
  if (duration === null) return;
  const { error } = await admin
    .from("round_teams")
    .update({ duration_seconds: duration })
    .eq("round_id", round.id)
    .is("duration_seconds", null);
  if (error) throw error;
}

/**
 * REVEAL: the caller has seen their role ("J'ai vu"). When every player of
 * the round has, the round moves on to PLAYING by itself (REGLES.md §4).
 */
export async function markRoleSeen(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room, player } = await requireMember(roomCode);
    requirePhase(room, "REVEAL");
    const round = await currentRound(admin, room);

    const { error: seenError } = await admin
      .from("round_roles")
      .update({ seen_at: new Date().toISOString() })
      .eq("round_id", round.id)
      .eq("player_id", player.id)
      .is("seen_at", null);
    if (seenError) throw seenError;
    const { error: progressError } = await admin
      .from("round_progress")
      .upsert(
        { round_id: round.id, player_id: player.id, step: "REVEAL" },
        { ignoreDuplicates: true },
      );
    if (progressError) throw progressError;

    const { count, error: countError } = await admin
      .from("round_roles")
      .select("player_id", { count: "exact", head: true })
      .eq("round_id", round.id)
      .is("seen_at", null);
    if (countError) throw countError;
    if (count !== 0) return;

    // Another last player (or the host forcing it) may have moved the room on.
    await transitionOnce(admin, room, "END_REVEAL");
  });
}

/**
 * Host only, PLAYING: "Top départ", pressed when LoL's clock shows 0:00.
 * Records `game_started_at` (the reference of the Double-face and the Droid)
 * and plans each Droid's orders server-side. They stay hidden until sent.
 */
export async function startGameClock(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireHost(roomCode);
    requirePhase(room, "PLAYING");
    const round = await currentRound(admin, room);
    const timing = droidTimingFromSettings(roomSettings(room));
    const startedAt = new Date();

    const { data: started, error: startError } = await admin
      .from("rounds")
      .update({ game_started_at: startedAt.toISOString() })
      .eq("id", round.id)
      .is("game_started_at", null)
      .select("id");
    if (startError) throw startError;
    if (!started || started.length === 0)
      throw new ActionError("GAME_ALREADY_STARTED");

    try {
      const { data: droids, error: droidsError } = await admin
        .from("round_roles")
        .select("player_id")
        .eq("round_id", round.id)
        .eq("role", "droid");
      if (droidsError) throw droidsError;

      const orders = droids.flatMap((droid) =>
        scheduleDroidOrders(secureRng, timing).map((order) => ({
          round_id: round.id,
          player_id: droid.player_id,
          text: order.text,
          sent_at: new Date(
            startedAt.getTime() + order.atSeconds * 1000,
          ).toISOString(),
        })),
      );
      if (orders.length > 0) {
        const { error: ordersError } = await admin
          .from("droid_orders")
          .insert(orders);
        if (ordersError) throw ordersError;
      }
    } catch (error) {
      // Roll back so the host can press again.
      await admin.from("droid_orders").delete().eq("round_id", round.id);
      await admin
        .from("rounds")
        .update({ game_started_at: null })
        .eq("id", round.id);
      throw error;
    }
  });
}

/**
 * Host only, FINISHED → LOBBY: « Rejouer avec les mêmes joueurs » (REGLES.md
 * §8). Same players, teams and settings; the previous game's rounds (and with
 * them roles, votes and scores) and the players' totals are cleared.
 */
export async function replayGame(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireHost(roomCode);
    const settings = roomSettings(room);
    // Throws InvalidTransitionError unless the game is FINISHED.
    const next = nextPhase(roundState(room, settings), "REPLAY");

    // Cleared first: round 1 of the new game must not clash with the old one.
    const { error: roundsError } = await admin
      .from("rounds")
      .delete()
      .eq("room_id", room.id);
    if (roundsError) throw roundsError;
    const { error: scoresError } = await admin
      .from("players")
      .update({ total_score: 0 })
      .eq("room_id", room.id);
    if (scoresError) throw scoresError;

    await commitRoomState(admin, room, next);
  });
}
