"use client";

import { useCallback, useState, useTransition } from "react";
import type { ActionErrorCode, ActionResult } from "@/lib/server/action-result";

/**
 * Runs a Server Action in a transition and keeps its last error code.
 * Resolves with the action's result.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionErrorCode | null>(null);

  const run = useCallback(
    <T>(action: () => Promise<ActionResult<T>>) =>
      new Promise<ActionResult<T>>((resolve) => {
        startTransition(async () => {
          const result = await action().catch((): ActionResult<T> => ({
            ok: false,
            code: "UNKNOWN",
          }));
          setError(result.ok ? null : result.code);
          resolve(result);
        });
      }),
    [],
  );

  return { run, pending, error, clearError: () => setError(null) };
}
