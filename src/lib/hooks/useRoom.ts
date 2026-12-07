"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import type { Tables } from "@/lib/supabase/database.types";

export type RoomRow = Tables<"rooms">;
export type PlayerRow = Tables<"players">;

export type RoomState =
  | { status: "loading" }
  /** Not a member (or no such room: RLS hides rooms you are not in). */
  | { status: "outside"; kicked: boolean }
  | { status: "error" }
  | { status: "ready"; room: RoomRow; players: PlayerRow[]; me: PlayerRow };

/**
 * Live state of a room for the signed-in user: the room row and its players,
 * kept up to date with Supabase Realtime (no polling). RLS only lets members
 * read a room, so a non-member gets `outside`.
 */
export function useRoom(
  code: string,
  userId: string,
): { state: RoomState; reload: () => Promise<void> } {
  const [state, setState] = useState<RoomState>({ status: "loading" });
  const wasMember = useRef(false);
  const playerIds = useRef<Set<string>>(new Set());
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the latest load may set state: an older, slower answer (e.g. the
    // previous phase) must not overwrite a newer one.
    const request = ++latestLoad.current;
    const isStale = () => request !== latestLoad.current;
    const supabase = createClient();
    const { data: room, error } = await supabase
      .from("rooms")
      .select("*")
      .eq("code", code)
      .maybeSingle();
    if (isStale()) return;
    if (error) {
      setState({ status: "error" });
      return;
    }
    const { data: players, error: playersError } = room
      ? await supabase
          .from("players")
          .select("*")
          .eq("room_id", room.id)
          .order("joined_at")
      : { data: [], error: null };
    if (isStale()) return;
    if (playersError) {
      setState({ status: "error" });
      return;
    }

    const me = players.find((p) => p.user_id === userId);
    playerIds.current = new Set(players.map((p) => p.id));
    if (!room || !me) {
      setState({ status: "outside", kicked: wasMember.current });
      return;
    }
    wasMember.current = true;
    setState({ status: "ready", room, players, me });
  }, [code, userId]);

  useEffect(() => {
    // Initial load; every later update comes from Realtime. load() only sets
    // state after awaiting the database, so this is not a synchronous setState.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const roomId = state.status === "ready" ? state.room.id : null;

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    const reload = () => void load();
    const channel = supabase
      .channel(`room-data:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${roomId}`,
        },
        reload,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "players",
          filter: `room_id=eq.${roomId}`,
        },
        reload,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "players",
          filter: `room_id=eq.${roomId}`,
        },
        reload,
      )
      // DELETE events cannot be filtered and only carry the primary key:
      // reload when the deleted player was one of ours (leave or kick).
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "players" },
        (payload) => {
          const id: unknown = payload.old.id;
          if (typeof id === "string" && playerIds.current.has(id)) reload();
        },
      )
      .subscribe((status) => {
        // Catch up on anything missed while (re)connecting.
        if (status === "SUBSCRIBED") reload();
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomId, load]);

  return { state, reload: load };
}
