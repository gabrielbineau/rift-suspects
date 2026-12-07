"use client";

import {
  isAuthApiError,
  isAuthSessionMissingError,
} from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export type SessionState =
  | { status: "loading" }
  | { status: "ready"; userId: string }
  | { status: "error" };

let pending: Promise<string> | null = null;

/**
 * Makes sure the browser has a Supabase session, signing in anonymously the
 * first time. The session lives in cookies, so Server Actions see it too and
 * a reload keeps the same user (reconnection). Shared by every caller.
 */
export function ensureSignedIn(): Promise<string> {
  pending ??= (async () => {
    const supabase = createClient();
    // getUser() checks the session with the Auth server: a stale session
    // (e.g. after a database reset) is replaced by a fresh anonymous one.
    const { data, error: userError } = await supabase.auth.getUser();
    if (data.user) return data.user.id;
    // A network error must not throw away the session (and the player's seat).
    const sessionIsInvalid =
      !userError ||
      isAuthSessionMissingError(userError) ||
      (isAuthApiError(userError) &&
        (userError.status === 401 || userError.status === 403));
    if (!sessionIsInvalid) throw userError;
    await supabase.auth.signOut({ scope: "local" });
    const { data: signIn, error } = await supabase.auth.signInAnonymously();
    if (error || !signIn.user) throw error ?? new Error("No anonymous user");
    return signIn.user.id;
  })().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

/** Signs in anonymously on first load and returns the user id once ready. */
export function useAnonymousSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    ensureSignedIn().then(
      (userId) => active && setState({ status: "ready", userId }),
      () => active && setState({ status: "error" }),
    );
    return () => {
      active = false;
    };
  }, []);
  return state;
}
