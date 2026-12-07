import "server-only";
import { z } from "zod";
import {
  nextPhase,
  parseSettings,
  PHASES,
  ROOM_FORMATS,
  type GameEvent,
  type Phase,
  type RoomSettings,
  type RoundState,
} from "@/lib/game";
import { ActionError } from "./action-result";
import type { AdminClient, RoomAccess } from "./room-access";

type Room = RoomAccess["room"];

const phaseSchema = z.enum(PHASES);
const formatSchema = z.enum(ROOM_FORMATS);

/** Settings of the room, the format column included. */
export function roomSettings(room: Room): RoomSettings {
  return {
    ...parseSettings(room.settings),
    format: formatSchema.parse(room.format),
  };
}

export function roundState(room: Room, settings: RoomSettings): RoundState {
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
export async function commitRoomState(
  admin: AdminClient,
  room: Room,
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

/** Timed phases: their end is stored in `phase_ends_at`, clients only display it. */
export function phaseEndsAt(
  phase: Phase,
  settings: RoomSettings,
): string | null {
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

/** Writes the phase (and the end of a timed phase) to the room's current round. */
export async function updateRoundPhase(
  admin: AdminClient,
  room: Room,
  next: RoundState,
  settings: RoomSettings,
): Promise<void> {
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

/**
 * Applies `event` through the engine's state machine and writes the new phase
 * to the room and its current round (with the end time of timed phases).
 */
export async function transition(
  admin: AdminClient,
  room: Room,
  event: GameEvent,
): Promise<RoundState> {
  const settings = roomSettings(room);
  // Throws InvalidTransitionError for a forbidden transition.
  const next = nextPhase(roundState(room, settings), event);
  await commitRoomState(admin, room, next);
  await updateRoundPhase(admin, room, next, settings);
  return next;
}

/** Same as `transition`, but a CONFLICT (someone else moved first) is not an error. */
export async function transitionOnce(
  admin: AdminClient,
  room: Room,
  event: GameEvent,
): Promise<void> {
  try {
    await transition(admin, room, event);
  } catch (error) {
    if (!(error instanceof ActionError && error.code === "CONFLICT"))
      throw error;
  }
}

/** The round being played in the room. */
export async function currentRound(admin: AdminClient, room: Room) {
  const { data, error } = await admin
    .from("rounds")
    .select("id, game_started_at, phase_ends_at")
    .eq("room_id", room.id)
    .eq("number", room.current_round)
    .single();
  if (error) throw error;
  return data;
}

export function requirePhase(room: Room, phase: Phase): void {
  if (room.phase !== phase) throw new ActionError("INVALID_TRANSITION");
}
