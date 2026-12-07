"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import {
  parseSecretInfo,
  ROLE_IDS,
  type RoleId,
  type SecretInfo,
} from "@/lib/game";
import { createClient } from "@/lib/supabase/browser";

export interface MyRole {
  roundId: string;
  role: RoleId;
  secret: SecretInfo | null;
}

const roleSchema = z.enum(ROLE_IDS);

/** The signed-in player's own role for a round. RLS never returns anyone else's. */
export function useMyRole(
  roundId: string | null,
  playerId: string,
): MyRole | null {
  const [myRole, setMyRole] = useState<MyRole | null>(null);

  useEffect(() => {
    if (!roundId) return;
    let active = true;
    void createClient()
      .from("round_roles")
      .select("role, secret")
      .eq("round_id", roundId)
      .eq("player_id", playerId)
      .maybeSingle()
      .then(({ data }) => {
        const role = roleSchema.safeParse(data?.role);
        if (!active || !data || !role.success) return;
        setMyRole({
          roundId,
          role: role.data,
          secret: parseSecretInfo(data.secret),
        });
      });
    return () => {
      active = false;
    };
  }, [roundId, playerId]);

  return myRole?.roundId === roundId ? myRole : null;
}
