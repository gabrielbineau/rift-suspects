"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

/**
 * Supabase Realtime Presence: announces this player as online in the room and
 * returns the ids of the players currently online. Only player ids are shared.
 */
export function usePresence(
  roomId: string,
  myPlayerId: string,
): ReadonlySet<string> {
  const [online, setOnline] = useState<ReadonlySet<string>>(
    () => new Set([myPlayerId]),
  );

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`room-presence:${roomId}`, {
      config: { presence: { key: myPlayerId } },
    });
    channel
      .on("presence", { event: "sync" }, () => {
        setOnline(new Set(Object.keys(channel.presenceState())));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({});
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomId, myPlayerId]);

  return online;
}
