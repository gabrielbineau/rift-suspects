import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { ActionError } from "./action-result";

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{5}$/);

export type AdminClient = ReturnType<typeof createAdminClient>;

export interface RoomAccess {
  admin: AdminClient;
  userId: string;
  room: Tables<"rooms">;
  player: Tables<"players">;
}

/** Id of the signed-in (anonymous) user, verified with the Supabase Auth server. */
export async function requireUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new ActionError("NOT_SIGNED_IN");
  return data.user.id;
}

/** Checks that the caller is a player of the room. Every room action starts here. */
export async function requireMember(rawCode: unknown): Promise<RoomAccess> {
  const parsed = roomCodeSchema.safeParse(rawCode);
  if (!parsed.success) throw new ActionError("INVALID_INPUT");
  const userId = await requireUserId();
  const admin = createAdminClient();

  const { data: room, error: roomError } = await admin
    .from("rooms")
    .select("*")
    .eq("code", parsed.data)
    .maybeSingle();
  if (roomError) throw roomError;
  if (!room) throw new ActionError("ROOM_NOT_FOUND");

  const { data: player, error: playerError } = await admin
    .from("players")
    .select("*")
    .eq("room_id", room.id)
    .eq("user_id", userId)
    .maybeSingle();
  if (playerError) throw playerError;
  if (!player) throw new ActionError("NOT_A_MEMBER");

  return { admin, userId, room, player };
}

/** Checks that the caller is the host of the room. */
export async function requireHost(rawCode: unknown): Promise<RoomAccess> {
  const access = await requireMember(rawCode);
  if (access.room.host_id !== access.userId) throw new ActionError("NOT_HOST");
  return access;
}
