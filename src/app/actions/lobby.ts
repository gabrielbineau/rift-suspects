"use server";

import { z } from "zod";
import {
  balanceTeams,
  DEFAULT_SETTINGS,
  generateRoomCode,
  nextHost,
  ROOM_FORMATS,
  roomSettingsSchema,
  TEAM_IDS,
  TEAM_MAX_PLAYERS,
  teamForNewPlayer,
  validateNickname,
  type NicknameIssue,
  type Player,
  type RoomFormat,
  type TeamId,
} from "@/lib/game";
import {
  ActionError,
  runAction,
  type ActionErrorCode,
  type ActionResult,
} from "@/lib/server/action-result";
import {
  requireHost,
  requireMember,
  requireUserId,
  roomCodeSchema,
  type AdminClient,
  type RoomAccess,
} from "@/lib/server/room-access";
import { secureRng } from "@/lib/server/rng";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";

const teamSchema = z.enum(TEAM_IDS);
const nicknameSchema = z.string().max(200);

const NICKNAME_ERRORS: Record<NicknameIssue, ActionErrorCode> = {
  empty: "NICKNAME_EMPTY",
  tooLong: "NICKNAME_TOO_LONG",
  taken: "NICKNAME_TAKEN",
};

const UNIQUE_VIOLATION = "23505";
const MAX_CODE_ATTEMPTS = 8;

async function loadPlayers(
  admin: AdminClient,
  roomId: string,
): Promise<Tables<"players">[]> {
  const { data, error } = await admin
    .from("players")
    .select("*")
    .eq("room_id", roomId)
    .order("joined_at");
  if (error) throw error;
  return data;
}

function toEnginePlayer(p: Tables<"players">): Player {
  return { id: p.id, nickname: p.nickname, team: teamSchema.parse(p.team) };
}

function checkNickname(
  nickname: string,
  players: readonly Tables<"players">[],
): string {
  const issue = validateNickname(
    nickname,
    players.map((p) => p.nickname),
  );
  if (issue) throw new ActionError(NICKNAME_ERRORS[issue]);
  return nickname.trim();
}

/** Lobby-only actions: teams and settings are frozen once a round has started. */
function requireLobby(room: RoomAccess["room"]): void {
  if (room.phase !== "LOBBY") throw new ActionError("NOT_IN_LOBBY");
}

function isNicknameConflict(error: { code: string; message: string }) {
  return (
    error.code === UNIQUE_VIOLATION &&
    error.message.includes("players_room_nickname_key")
  );
}

const createRoomSchema = z.object({
  nickname: nicknameSchema,
  format: z.enum(ROOM_FORMATS),
});

/** Creates a room with default settings; the caller becomes its host, in team A. */
export async function createRoom(
  input: unknown,
): Promise<ActionResult<{ code: string }>> {
  return runAction(async () => {
    const parsed = createRoomSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const nickname = checkNickname(parsed.data.nickname, []);
    const userId = await requireUserId();
    const admin = createAdminClient();
    const format: RoomFormat = parsed.data.format;

    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const code = generateRoomCode(secureRng);
      const { data: room, error } = await admin
        .from("rooms")
        .insert({
          code,
          host_id: userId,
          format,
          // Parsed so the value has the schema's (JSON-compatible) type.
          settings: roomSettingsSchema.parse({ ...DEFAULT_SETTINGS, format }),
        })
        .select("id")
        .single();
      if (error) {
        if (error.code === UNIQUE_VIOLATION) continue; // code already used
        throw error;
      }

      const { error: playerError } = await admin.from("players").insert({
        room_id: room.id,
        user_id: userId,
        nickname,
        team: "A",
        is_host: true,
      });
      if (playerError) {
        await admin.from("rooms").delete().eq("id", room.id);
        throw playerError;
      }
      return { code };
    }
    throw new Error("Could not find a free room code");
  });
}

const joinRoomSchema = z.object({ code: z.string(), nickname: nicknameSchema });

/**
 * Joins a room in the lobby, in the team that needs players the most.
 * Idempotent: a player who is already in the room is simply let back in
 * (reconnection), whatever the phase.
 */
export async function joinRoom(
  input: unknown,
): Promise<ActionResult<{ code: string }>> {
  return runAction(async () => {
    const parsed = joinRoomSchema.safeParse(input);
    const code = roomCodeSchema.safeParse(parsed.data?.code);
    if (!parsed.success || !code.success)
      throw new ActionError("INVALID_INPUT");
    const userId = await requireUserId();
    const admin = createAdminClient();

    const { data: room, error: roomError } = await admin
      .from("rooms")
      .select("*")
      .eq("code", code.data)
      .maybeSingle();
    if (roomError) throw roomError;
    if (!room) throw new ActionError("ROOM_NOT_FOUND");

    const players = await loadPlayers(admin, room.id);
    if (players.some((p) => p.user_id === userId)) return { code: room.code };
    requireLobby(room);

    const nickname = checkNickname(parsed.data.nickname, players);
    const format: RoomFormat = room.format === "duo" ? "duo" : "single";
    const team = teamForNewPlayer(players.map(toEnginePlayer), format);
    if (!team) throw new ActionError("ROOM_FULL");

    const { error } = await admin.from("players").insert({
      room_id: room.id,
      user_id: userId,
      nickname,
      team,
      is_host: false,
    });
    if (error) {
      if (isNicknameConflict(error)) throw new ActionError("NICKNAME_TAKEN");
      // Same user joining twice at once: the other request won, we are in.
      if (error.code !== UNIQUE_VIOLATION) throw error;
    }
    return { code: room.code };
  });
}

/**
 * Leaves the room. If the host leaves, the earliest joined remaining player
 * becomes host. The last player to leave deletes the room.
 */
export async function leaveRoom(roomCode: string): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room, player } = await requireMember(roomCode);
    requireLobby(room);

    const { error } = await admin.from("players").delete().eq("id", player.id);
    if (error) throw error;

    const remaining = await loadPlayers(admin, room.id);
    if (remaining.length === 0) {
      const { error: roomError } = await admin
        .from("rooms")
        .delete()
        .eq("id", room.id);
      if (roomError) throw roomError;
      return;
    }
    if (room.host_id === player.user_id) {
      await transferHost(admin, room.id, remaining);
    }
  });
}

async function transferHost(
  admin: AdminClient,
  roomId: string,
  remaining: readonly Tables<"players">[],
): Promise<void> {
  const newHostId = nextHost(
    remaining.map((p) => ({ id: p.id, joinedAt: p.joined_at })),
  );
  const newHost = remaining.find((p) => p.id === newHostId);
  if (!newHost) return;
  const { error: roomError } = await admin
    .from("rooms")
    .update({ host_id: newHost.user_id })
    .eq("id", roomId);
  if (roomError) throw roomError;
  const { error } = await admin
    .from("players")
    .update({ is_host: true })
    .eq("id", newHost.id);
  if (error) throw error;
}

const playerIdSchema = z.uuid();

/** Host only. Removes another player from the room (lobby only). */
export async function kickPlayer(
  roomCode: string,
  playerId: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const target = playerIdSchema.safeParse(playerId);
    if (!target.success) throw new ActionError("INVALID_INPUT");
    const { admin, room, player } = await requireHost(roomCode);
    requireLobby(room);
    if (target.data === player.id) throw new ActionError("CANNOT_KICK_SELF");

    const { data, error } = await admin
      .from("players")
      .delete()
      .eq("id", target.data)
      .eq("room_id", room.id)
      .select("id");
    if (error) throw error;
    if (data.length === 0) throw new ActionError("PLAYER_NOT_FOUND");
  });
}

/** Moves a player to a team (duo format, lobby only), refusing a full team. */
async function moveToTeam(
  access: RoomAccess,
  playerId: string,
  rawTeam: unknown,
): Promise<void> {
  const team = teamSchema.safeParse(rawTeam);
  if (!team.success) throw new ActionError("INVALID_INPUT");
  const { admin, room } = access;
  requireLobby(room);
  if (room.format !== "duo") throw new ActionError("WRONG_FORMAT");

  const players = await loadPlayers(admin, room.id);
  const target = players.find((p) => p.id === playerId);
  if (!target) throw new ActionError("PLAYER_NOT_FOUND");
  if (target.team === team.data) return;
  const teamSize = players.filter((p) => p.team === team.data).length;
  if (teamSize >= TEAM_MAX_PLAYERS) throw new ActionError("TEAM_FULL");

  const { error } = await admin
    .from("players")
    .update({ team: team.data satisfies TeamId })
    .eq("id", target.id);
  if (error) throw error;
}

/** Any player: picks their own team in duo format. */
export async function chooseTeam(
  roomCode: string,
  team: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const access = await requireMember(roomCode);
    await moveToTeam(access, access.player.id, team);
  });
}

/** Host only: moves any player to a team in duo format. */
export async function movePlayer(
  roomCode: string,
  playerId: string,
  team: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const target = playerIdSchema.safeParse(playerId);
    if (!target.success) throw new ActionError("INVALID_INPUT");
    const access = await requireHost(roomCode);
    await moveToTeam(access, target.data, team);
  });
}

/** Host only: evens out team sizes with the engine's balanceTeams (duo format). */
export async function balanceRoomTeams(
  roomCode: string,
): Promise<ActionResult> {
  return runAction(async () => {
    const { admin, room } = await requireHost(roomCode);
    requireLobby(room);
    if (room.format !== "duo") throw new ActionError("WRONG_FORMAT");

    const players = (await loadPlayers(admin, room.id)).map(toEnginePlayer);
    const balanced = balanceTeams(players, "duo");
    for (const p of balanced) {
      const before = players.find((q) => q.id === p.id);
      if (before?.team === p.team) continue;
      const { error } = await admin
        .from("players")
        .update({ team: p.team })
        .eq("id", p.id);
      if (error) throw error;
    }
  });
}

/**
 * Host only, lobby only: replaces the room settings after Zod validation.
 * Switching to single format puts everybody back in team A.
 */
export async function updateSettings(
  roomCode: string,
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = roomSettingsSchema.safeParse(input);
    if (!parsed.success) throw new ActionError("INVALID_INPUT");
    const { admin, room } = await requireHost(roomCode);
    requireLobby(room);
    const settings = parsed.data;

    const { data, error } = await admin
      .from("rooms")
      .update({ settings, format: settings.format })
      .eq("id", room.id)
      .eq("phase", "LOBBY")
      .select("id");
    if (error) throw error;
    if (data.length === 0) throw new ActionError("CONFLICT");

    if (settings.format === "single") {
      const { error: teamError } = await admin
        .from("players")
        .update({ team: "A" })
        .eq("room_id", room.id)
        .neq("team", "A");
      if (teamError) throw teamError;
    }
  });
}
