/**
 * Inactive rooms cleanup (REGLES.md §8) against a real Supabase database:
 * `npm run test:rls`. Rooms idle for more than 24 h are deleted with their
 * players and rounds; active rooms stay; clients cannot trigger it.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

const envFile = process.env.SUPABASE_ENV_FILE ?? ".env.local";
process.loadEnvFile(envFile);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) {
  throw new Error(`Supabase URL and keys are required in ${envFile}`);
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin: Client = createClient<Database>(url, serviceKey, options);

function must<T>(result: { data: T; error: unknown }): NonNullable<T> {
  if (result.error) throw result.error;
  if (result.data === null || result.data === undefined)
    throw new Error("no data");
  return result.data;
}

const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 3_600_000).toISOString();
const randomCode = () =>
  Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "X");

let user: Client;
let userId: string;
const roomIds: Record<"idle" | "active" | "newcomer", string> = {
  idle: "",
  active: "",
  newcomer: "",
};

/** A room with one player and one round; `idleHours` back-dates its activity. */
async function createRoom(
  idleHours: number,
  joinedHoursAgo: number,
): Promise<string> {
  const room = must(
    await admin
      .from("rooms")
      .insert({ code: randomCode(), host_id: userId })
      .select("id")
      .single(),
  );
  must(
    await admin
      .from("players")
      .insert({
        room_id: room.id,
        user_id: userId,
        nickname: "Anna",
        is_host: true,
        joined_at: hoursAgo(joinedHoursAgo),
      })
      .select("id"),
  );
  must(
    await admin
      .from("rounds")
      .insert({ room_id: room.id, number: 1 })
      .select("id"),
  );
  must(
    await admin
      .from("rooms")
      .update({ last_activity_at: hoursAgo(idleHours) })
      .eq("id", room.id)
      .select("id"),
  );
  return room.id;
}

beforeAll(async () => {
  user = createClient<Database>(url, anonKey, options);
  const { data, error } = await user.auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error("no user");
  userId = data.user.id;

  roomIds.idle = await createRoom(25, 25);
  roomIds.active = await createRoom(1, 25);
  // Idle room, but a player joined less than 24 h ago.
  roomIds.newcomer = await createRoom(25, 2);
});

afterAll(async () => {
  await admin.from("rooms").delete().in("id", Object.values(roomIds));
  await admin.auth.admin.deleteUser(userId);
});

describe("inactive rooms cleanup", () => {
  it("bumps last_activity_at whenever the room changes", async () => {
    const before = Date.now();
    const room = must(
      await admin
        .from("rooms")
        .update({ settings: { rounds: 2 } })
        .eq("id", roomIds.active)
        .select("last_activity_at")
        .single(),
    );
    expect(new Date(room.last_activity_at).getTime()).toBeGreaterThan(
      before - 5000,
    );
  });

  it("cannot be run by a client", async () => {
    const { error } = await user.rpc("delete_inactive_rooms");
    expect(error).not.toBeNull();
    const rooms = must(
      await admin.from("rooms").select("id").in("id", Object.values(roomIds)),
    );
    expect(rooms).toHaveLength(3);
  });

  it("deletes rooms idle for more than 24 h, with their players and rounds", async () => {
    const deleted = must(await admin.rpc("delete_inactive_rooms"));
    expect(deleted).toBeGreaterThanOrEqual(1);

    const rooms = must(
      await admin.from("rooms").select("id").in("id", Object.values(roomIds)),
    );
    expect(rooms.map((r) => r.id).sort()).toEqual(
      [roomIds.active, roomIds.newcomer].sort(),
    );
    const players = must(
      await admin.from("players").select("id").eq("room_id", roomIds.idle),
    );
    const rounds = must(
      await admin.from("rounds").select("id").eq("room_id", roomIds.idle),
    );
    expect(players).toEqual([]);
    expect(rounds).toEqual([]);
  });
});
