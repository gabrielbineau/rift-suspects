/**
 * RLS integration tests: run against a real Supabase database with the
 * migrations applied. `npm run test:rls` (default env file: .env.local),
 * Another env file: SUPABASE_ENV_FILE=.env.hosted.local npm run test:rls
 *
 * Players A (host) and B are teammates; C is a stranger to the room.
 * Everything is created with the service_role client, then read as A, B, C.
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

async function signInAnonymously(): Promise<{
  client: Client;
  userId: string;
}> {
  const client = createClient<Database>(url!, anonKey!, options);
  const { data, error } = await client.auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error("no user");
  return { client, userId: data.user.id };
}

function must<T>(result: { data: T; error: unknown }): NonNullable<T> {
  if (result.error) throw result.error;
  if (result.data === null || result.data === undefined)
    throw new Error("no data");
  return result.data;
}

const minutesFromNow = (m: number) =>
  new Date(Date.now() + m * 60_000).toISOString();
const code = Math.random()
  .toString(36)
  .slice(2, 7)
  .toUpperCase()
  .padEnd(5, "X");

let a: Client, b: Client, c: Client;
const userIds: string[] = [];
let roomId: string, roundId: string, playerA: string, playerB: string;
let pastOrderId: string;
let pastWordId: string;

async function setRoundPhase(phase: string) {
  must(
    await admin.from("rounds").update({ phase }).eq("id", roundId).select("id"),
  );
}

beforeAll(async () => {
  const [ua, ub, uc] = await Promise.all([
    signInAnonymously(),
    signInAnonymously(),
    signInAnonymously(),
  ]);
  [a, b, c] = [ua.client, ub.client, uc.client];
  userIds.push(ua.userId, ub.userId, uc.userId);

  const room = must(
    await admin
      .from("rooms")
      .insert({ code, host_id: ua.userId, phase: "VOTING", current_round: 1 })
      .select("id")
      .single(),
  );
  roomId = room.id;

  const players = must(
    await admin
      .from("players")
      .insert([
        {
          room_id: roomId,
          user_id: ua.userId,
          nickname: "Anna",
          is_host: true,
        },
        {
          room_id: roomId,
          user_id: ub.userId,
          nickname: "Bilal",
          is_host: false,
        },
      ])
      .select("id, user_id"),
  );
  playerA = players.find((p) => p.user_id === ua.userId)!.id;
  playerB = players.find((p) => p.user_id === ub.userId)!.id;

  const round = must(
    await admin
      .from("rounds")
      .insert({ room_id: roomId, number: 1, phase: "VOTING" })
      .select("id")
      .single(),
  );
  roundId = round.id;

  must(
    await admin
      .from("round_roles")
      .insert([
        { round_id: roundId, player_id: playerA, role: "droid" },
        {
          round_id: roundId,
          player_id: playerB,
          role: "romeo",
          secret: { kind: "romeo", soulmateId: playerA },
        },
      ])
      .select("player_id"),
  );
  const orders = must(
    await admin
      .from("droid_orders")
      .insert([
        {
          round_id: roundId,
          player_id: playerA,
          text: "past",
          sent_at: minutesFromNow(-1),
        },
        {
          round_id: roundId,
          player_id: playerA,
          text: "future",
          sent_at: minutesFromNow(10),
        },
      ])
      .select("id, text"),
  );
  pastOrderId = orders.find((o) => o.text === "past")!.id;
  // B's secret words (the table does not care about the role).
  const words = must(
    await admin
      .from("chatterbox_words")
      .insert([
        {
          round_id: roundId,
          player_id: playerB,
          word: "past",
          sent_at: minutesFromNow(-1),
        },
        {
          round_id: roundId,
          player_id: playerB,
          word: "future",
          sent_at: minutesFromNow(5),
        },
      ])
      .select("id, word"),
  );
  pastWordId = words.find((w) => w.word === "past")!.id;
  must(
    await admin
      .from("role_guesses")
      .insert([
        {
          round_id: roundId,
          voter_id: playerA,
          target_id: playerB,
          guessed_role: "impostor",
        },
        {
          round_id: roundId,
          voter_id: playerB,
          target_id: playerA,
          guessed_role: "droid",
        },
      ])
      .select("voter_id"),
  );
  must(
    await admin
      .from("rule_checks")
      .insert({
        round_id: roundId,
        voter_id: playerA,
        target_id: playerB,
        respected: true,
      })
      .select("voter_id"),
  );
});

afterAll(async () => {
  if (roomId) await admin.from("rooms").delete().eq("id", roomId);
  await Promise.all(userIds.map((id) => admin.auth.admin.deleteUser(id)));
});

describe("secret roles (round_roles)", () => {
  it("B reads only their own role, never A's", async () => {
    const rows = must(
      await b.from("round_roles").select("player_id, role, secret"),
    );
    expect(rows.map((r) => r.player_id)).toEqual([playerB]);
  });

  it("A reads their own role", async () => {
    const rows = must(await a.from("round_roles").select("player_id, role"));
    expect(rows).toEqual([{ player_id: playerA, role: "droid" }]);
  });

  it("A's role stays hidden from B even at SCORING", async () => {
    await setRoundPhase("SCORING");
    try {
      const rows = must(
        await b
          .from("round_roles")
          .select("player_id")
          .eq("player_id", playerA),
      );
      expect(rows).toEqual([]);
    } finally {
      await setRoundPhase("VOTING");
    }
  });
});

describe("droid orders", () => {
  it("B cannot read A's orders", async () => {
    expect(must(await b.from("droid_orders").select("id"))).toEqual([]);
  });

  it("A reads only orders already sent", async () => {
    const rows = must(await a.from("droid_orders").select("id"));
    expect(rows.map((r) => r.id)).toEqual([pastOrderId]);
  });
});

describe("Bavard words", () => {
  it("A cannot read B's words", async () => {
    expect(must(await a.from("chatterbox_words").select("id"))).toEqual([]);
  });

  it("B reads only words already sent", async () => {
    const rows = must(await b.from("chatterbox_words").select("id"));
    expect(rows.map((r) => r.id)).toEqual([pastWordId]);
  });

  it("B cannot tick a word directly (only through the Server Action)", async () => {
    await b
      .from("chatterbox_words")
      .update({ said: true })
      .eq("id", pastWordId);
    const row = must(
      await admin
        .from("chatterbox_words")
        .select("said")
        .eq("id", pastWordId)
        .single(),
    );
    expect(row.said).toBe(false);
  });

  it("gives B the time of their next word only", async () => {
    const next = must(
      await b.rpc("my_next_chatterbox_word_at", { p_round_id: roundId }),
    );
    const minutes = (new Date(next).getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(4);
    expect(minutes).toBeLessThanOrEqual(5);
    const { data, error } = await a.rpc("my_next_chatterbox_word_at", {
      p_round_id: roundId,
    });
    expect(error).toBeNull();
    expect(data).toBeNull();
  });
});

describe("votes (role_guesses)", () => {
  it("before SCORING, B reads only their own votes", async () => {
    const rows = must(await b.from("role_guesses").select("voter_id"));
    expect(rows.map((r) => r.voter_id)).toEqual([playerB]);
  });

  it("at SCORING, the whole room reads every vote", async () => {
    await setRoundPhase("SCORING");
    try {
      const rows = must(await b.from("role_guesses").select("voter_id"));
      expect(rows.map((r) => r.voter_id).sort()).toEqual(
        [playerA, playerB].sort(),
      );
    } finally {
      await setRoundPhase("VOTING");
    }
  });

  it("rule checks stay private to the voter", async () => {
    expect(must(await b.from("rule_checks").select("voter_id"))).toEqual([]);
    expect(must(await a.from("rule_checks").select("voter_id"))).toHaveLength(
      1,
    );
  });
});

describe("room visibility", () => {
  it("members see the room and its players", async () => {
    expect(must(await b.from("rooms").select("id"))).toEqual([{ id: roomId }]);
    expect(must(await b.from("players").select("id"))).toHaveLength(2);
  });

  it("a stranger sees nothing of the room", async () => {
    expect(must(await c.from("rooms").select("id"))).toEqual([]);
    expect(must(await c.from("players").select("id"))).toEqual([]);
    expect(must(await c.from("rounds").select("id"))).toEqual([]);
    expect(must(await c.from("role_guesses").select("voter_id"))).toEqual([]);
  });
});

describe("clients cannot write game state", () => {
  it("cannot insert a role, a vote or a score", async () => {
    const role = await b
      .from("round_roles")
      .insert({ round_id: roundId, player_id: playerB, role: "impostor" });
    expect(role.error).not.toBeNull();
    const vote = await b.from("role_guesses").insert({
      round_id: roundId,
      voter_id: playerB,
      target_id: playerA,
      guessed_role: "impostor",
    });
    expect(vote.error).not.toBeNull();
    const score = await b.from("round_scores").insert({
      round_id: roundId,
      player_id: playerB,
      role: "romeo",
      points: 99,
    });
    expect(score.error).not.toBeNull();
  });

  it("even the host cannot change the room phase or settings directly", async () => {
    const update = await a
      .from("rooms")
      .update({ phase: "SCORING" })
      .eq("id", roomId);
    expect(update.error).not.toBeNull();
    const room = must(
      await admin.from("rooms").select("phase").eq("id", roomId).single(),
    );
    expect(room.phase).toBe("VOTING");
  });

  it("cannot move between teams or change their score", async () => {
    const update = await b
      .from("players")
      .update({ total_score: 99 })
      .eq("id", playerB);
    expect(update.error).not.toBeNull();
  });
});

describe("player stats", () => {
  it("cannot be entered outside STATS", async () => {
    const insert = await b
      .from("player_stats")
      .insert({ round_id: roundId, player_id: playerB, kills: 1 });
    expect(insert.error).not.toBeNull();
  });

  it("during STATS: own stats yes, a teammate's no, host can correct anyone", async () => {
    await setRoundPhase("STATS");
    try {
      const own = await b.from("player_stats").insert({
        round_id: roundId,
        player_id: playerB,
        kills: 3,
        deaths: 1,
        assists: 2,
        damage: 12000,
      });
      expect(own.error).toBeNull();

      const other = await b
        .from("player_stats")
        .insert({ round_id: roundId, player_id: playerA, kills: 0 });
      expect(other.error).not.toBeNull();

      const validate = await b
        .from("player_stats")
        .update({ validated_by_host: true })
        .eq("round_id", roundId)
        .eq("player_id", playerB);
      expect(validate.error).not.toBeNull();

      const corrected = must(
        await a
          .from("player_stats")
          .update({ kills: 4 })
          .eq("round_id", roundId)
          .eq("player_id", playerB)
          .select("kills"),
      );
      expect(corrected).toEqual([{ kills: 4 }]);
    } finally {
      await setRoundPhase("VOTING");
    }
  });
});

describe("round progress (who has seen their role, never what)", () => {
  it("members read it, strangers do not, clients cannot write it", async () => {
    must(
      await admin
        .from("round_progress")
        .insert({ round_id: roundId, player_id: playerA, step: "REVEAL" })
        .select("player_id"),
    );
    const seen = must(await b.from("round_progress").select("player_id, step"));
    expect(seen).toEqual([{ player_id: playerA, step: "REVEAL" }]);
    expect(must(await c.from("round_progress").select("player_id"))).toEqual(
      [],
    );
    const insert = await b
      .from("round_progress")
      .insert({ round_id: roundId, player_id: playerB, step: "REVEAL" });
    expect(insert.error).not.toBeNull();
  });
});

describe("next Droid order time", () => {
  it("gives the Droid the time of their next order only", async () => {
    const next = must(
      await a.rpc("my_next_droid_order_at", { p_round_id: roundId }),
    );
    const minutes = (new Date(next).getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(9);
    expect(minutes).toBeLessThanOrEqual(10);
  });

  it("tells nothing to another player", async () => {
    const { data, error } = await b.rpc("my_next_droid_order_at", {
      p_round_id: roundId,
    });
    expect(error).toBeNull();
    expect(data).toBeNull();
  });
});
