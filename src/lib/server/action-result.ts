import { GameError } from "@/lib/game";
import type { fr } from "@/lib/i18n/fr";

/** Stable error codes returned by Server Actions, mapped to text by `fr.errors`. */
export type ActionErrorCode = keyof typeof fr.errors;

/** What every Server Action returns. Errors are values: thrown errors are masked by Next in production. */
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; code: ActionErrorCode };

/** Expected failure inside an action (auth, membership, input…). */
export class ActionError extends Error {
  constructor(readonly code: ActionErrorCode) {
    super(code);
    this.name = "ActionError";
  }
}

const GAME_ERROR_CODES: Partial<Record<string, ActionErrorCode>> = {
  INVALID_TRANSITION: "INVALID_TRANSITION",
  INVALID_TEAMS: "INVALID_TEAMS",
  NOT_ENOUGH_ROLES: "NOT_ENOUGH_ROLES",
  INVALID_VOTE: "INVALID_VOTE",
  MISSING_TEAM_RESULT: "RESULTS_MISSING",
};

/** Turns any error into an ActionResult; unexpected errors are logged server-side only. */
export function toActionError(error: unknown): {
  ok: false;
  code: ActionErrorCode;
} {
  if (error instanceof ActionError) return { ok: false, code: error.code };
  if (error instanceof GameError) {
    return { ok: false, code: GAME_ERROR_CODES[error.code] ?? "UNKNOWN" };
  }
  console.error("[action] unexpected error", error);
  return { ok: false, code: "UNKNOWN" };
}

/** Runs an action body and converts thrown errors into an ActionResult. */
export async function runAction<T>(
  body: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (error) {
    return toActionError(error);
  }
}
