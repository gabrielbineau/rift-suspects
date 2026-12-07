"use server";

import { z } from "zod";
import {
  assignRoles,
  nextPhase,
  parseSettings,
  PHASES,
  scheduleDroidOrders,
  ROOM_FORMATS,
  TEAM_IDS,
  teamsInPlay,
  type GameEvent,
  type Phase,
  type Player,
  type RoomSettings,
  type RoundState,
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
import { secureRng } from "@/lib/server/rng";

const phaseSchema = z.enum(PHASES);
const formatSchema = z.enum(ROOM_FORMATS);
const teamSchema = z.enum(TEAM_IDS);

function roomSettings(room: RoomAccess["room"]): RoomSettings {
  return {
    ...parseSettings(room.settings),
    format: formatSchema.parse(room.format),
  };
}

function roundState(
  room: RoomAccess["room"],
  settings: RoomSettings,
): RoundState {
  return {
    phase: phaseSchema.parse(room.phase),
    round: room.current_round,
    totalRounds: settings.rounds,
  };
}

/**
 * Moves the room to `next` only if nobody changed it since we read it
 * (optimistic lock on phase + round). Throws CONFLICT otherwise.
 */
async function commitRoomState(
  admin: AdminClient,
  room: RoomAccess["room"],
  next: RoundState,
): Promise<void> {
  const { data, error } = await admin
    .from("rooms")
    .update({ phase: next.phase, current_round: next.round })
    .eq("id", room.id)
    .eq("phase", room.phase)
    .eq("current_round", room.current_round)
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new ActionError("CONFLICT");
}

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
 * Host-driven transitions that need no extra computation. END_VOTING is not
 * here: it computes scores and gets its own action with the voting phase.
 */
const advanceEventSchema = z.enum([
  "END_REVEAL",
  "END_GAME",
  "VALIDATE_STATS",
  "END_DEBATE",
  "FINISH",
] as const satisfies readonly GameEvent[]);

/** Timed phases: their end is stored in `phase_ends_at`, clients only display it. */
function phaseEndsAt(phase: Phase, settings: RoomSettings): string | null {
  const seconds =
    phase === "DEBATE"
      ? settings.debateSeconds
      : phase === "VOTING"
        ? settings.votingSeconds
        : null;
  return seconds === null
    ? null
    : new Date(Date.now() + seconds * 1000).toISOString();
}

/**
 * Applies `event` through the engine's state machine and writes the new phase
 * to the room and its current round (with the end time of timed phases).
 */
async function transition(
  admin: AdminClient,
  room: RoomAccess["room"],
  event: GameEvent,
): Promise<void> {
  const settings = roomSettings(room);
  // Throws InvalidTransitionError for a forbidden transition.
  const next = nextPhase(roundState(room, settings), event);

  await commitRoomState(admin, room, next);
  const { error } = await admin
    .from("rounds")
    .update({
      phase: next.phase,
      phase_ends_at: phaseEndsAt(next.phase, settings),
    })
    .eq("room_id", room.id)
    .eq("number", next.round);
  if (error) throw error;
}

/** The round being played in the room. */
async function currentRound(admin: AdminClient, room: RoomAccess["room"]) {
  const { data, error } = await admin
    .from("rounds")
    .select("id, game_started_at")
    .eq("room_id", room.id)
    .eq("number", room.current_round)
    .single();
  if (error) throw error;
  return data;
}

function requirePhase(room: RoomAccess["room"], phase: Phase): void {
  if (room.phase !== phase) throw new ActionError("INVALID_TRANSITION");
}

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
  });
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

    try {
      await transition(admin, room, "END_REVEAL");
    } catch (error) {
      // Another last player (or the host forcing it) already moved the room on.
      if (!(error instanceof ActionError && error.code === "CONFLICT"))
        throw error;
    }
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
        scheduleDroidOrders(secureRng).map((order) => ({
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
