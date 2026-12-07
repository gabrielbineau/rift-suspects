"use client";

import { useState } from "react";
import { submitVote } from "@/app/actions/round-end";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ROLES, RULE_CHECKED_ROLES, ROLE_IDS, type RoleId } from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

interface BallotFormProps {
  roomCode: string;
  teammates: PlayerRow[];
  activeRoles: readonly RoleId[];
  /** Option « consignes votées »: ask about Roméo, Droïde and Bavard. */
  ruleChecks: boolean;
  onLocked: () => void;
}

const isRoleId = (value: string): value is RoleId =>
  (ROLE_IDS as readonly string[]).includes(value);

/**
 * One role per teammate, among the active roles (REGLES.md §6). With the
 * option on, guessing Roméo, Droïde or Bavard adds a yes/no rule question.
 */
export function BallotForm({
  roomCode,
  teammates,
  activeRoles,
  ruleChecks,
  onLocked,
}: BallotFormProps) {
  const [guesses, setGuesses] = useState<Record<string, RoleId>>({});
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const { run, pending, error } = useAction();

  const asksRule = (id: string) => {
    const role = guesses[id];
    return (
      ruleChecks && role !== undefined && RULE_CHECKED_ROLES.includes(role)
    );
  };
  const complete = teammates.every(
    (t) =>
      guesses[t.id] !== undefined &&
      (!asksRule(t.id) || checks[t.id] !== undefined),
  );

  async function submit() {
    if (!complete || !window.confirm(fr.voting.submitConfirm)) return;
    const result = await run(() =>
      submitVote(roomCode, {
        ballot: teammates.map((t) => ({
          targetId: t.id,
          guessedRole: guesses[t.id],
        })),
        ruleChecks: teammates
          .filter((t) => asksRule(t.id))
          .map((t) => ({ targetId: t.id, respected: checks[t.id] })),
      }),
    );
    if (result.ok || result.code === "ALREADY_VOTED") onLocked();
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {teammates.map((t) => (
        <div
          key={t.id}
          className="flex flex-col gap-2 rounded-xl border border-white/10 p-3"
          data-testid="ballot-row"
        >
          <label className="flex flex-col gap-1.5" htmlFor={`guess-${t.id}`}>
            <span className="font-medium">{t.nickname}</span>
            <select
              id={`guess-${t.id}`}
              aria-label={fr.voting.roleFor(t.nickname)}
              value={guesses[t.id] ?? ""}
              onChange={(e) => {
                const value = e.target.value;
                if (isRoleId(value)) setGuesses({ ...guesses, [t.id]: value });
              }}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-base focus:border-violet-400 focus:outline-none"
            >
              <option value="" disabled>
                {fr.voting.pick}
              </option>
              {activeRoles.map((role) => (
                <option key={role} value={role}>
                  {ROLES[role].name}
                </option>
              ))}
            </select>
          </label>
          {asksRule(t.id) && (
            <fieldset className="flex items-center justify-between gap-3">
              <legend className="sr-only">
                {`${t.nickname} : ${fr.voting.ruleQuestion}`}
              </legend>
              <span aria-hidden className="text-sm text-zinc-300">
                {fr.voting.ruleQuestion}
              </span>
              <div className="flex gap-2">
                {([true, false] as const).map((value) => (
                  <Button
                    key={String(value)}
                    size="sm"
                    variant={checks[t.id] === value ? "primary" : "secondary"}
                    aria-pressed={checks[t.id] === value}
                    onClick={() => setChecks({ ...checks, [t.id]: value })}
                  >
                    {value ? fr.voting.yes : fr.voting.no}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      ))}
      <ErrorMessage code={error} />
      <Button type="submit" className="py-3" disabled={!complete || pending}>
        {fr.voting.submit}
      </Button>
    </form>
  );
}
