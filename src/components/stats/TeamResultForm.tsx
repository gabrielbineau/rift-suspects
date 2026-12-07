"use client";

import { useState } from "react";
import { saveTeamResult } from "@/app/actions/round-end";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField } from "@/components/ui/TextField";
import { MAX_GAME_SECONDS, type GameOutcome, type TeamId } from "@/lib/game";
import { splitDuration } from "@/lib/format";
import { useAction } from "@/lib/hooks/useAction";
import type { TeamResultRow } from "@/lib/hooks/useRoundResults";
import { fr } from "@/lib/i18n/fr";

interface TeamResultFormProps {
  roomCode: string;
  team: TeamId;
  /** Shown as a title in the 2-team format. */
  showTeam: boolean;
  row: TeamResultRow | undefined;
  sameGame: boolean;
}

const OUTCOMES: GameOutcome[] = ["win", "loss"];

/** Host only: a team's outcome and game duration (prefilled from the clock). */
export function TeamResultForm({
  roomCode,
  team,
  showTeam,
  row,
  sameGame,
}: TeamResultFormProps) {
  const initial =
    row?.duration_seconds != null ? splitDuration(row.duration_seconds) : null;
  const [outcome, setOutcome] = useState<GameOutcome | null>(
    row?.result === "win" || row?.result === "loss" ? row.result : null,
  );
  const [minutes, setMinutes] = useState(
    initial ? String(initial.minutes) : "",
  );
  const [seconds, setSeconds] = useState(
    initial ? String(initial.seconds) : "",
  );
  const [saved, setSaved] = useState(false);
  const { run, pending, error } = useAction();

  const min = /^\d+$/.test(minutes) ? Number(minutes) : NaN;
  const sec =
    seconds === "" ? 0 : /^\d+$/.test(seconds) ? Number(seconds) : NaN;
  const duration = min * 60 + sec;
  const valid =
    outcome !== null &&
    Number.isInteger(duration) &&
    sec < 60 &&
    duration <= MAX_GAME_SECONDS;

  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      setSaved(false);
      set(value);
    };

  return (
    <form
      className="flex flex-col gap-3"
      data-testid={`team-result-${team}`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || outcome === null) return;
        const result = await run(() =>
          saveTeamResult(roomCode, {
            team,
            outcome,
            durationSeconds: duration,
            sameGame,
          }),
        );
        setSaved(result.ok);
      }}
    >
      {showTeam && <h3 className="font-semibold">{fr.lobby.team(team)}</h3>}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm text-zinc-300">
          {fr.stats.result}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {OUTCOMES.map((o) => (
            <Button
              key={o}
              variant={outcome === o ? "primary" : "secondary"}
              aria-pressed={outcome === o}
              onClick={() => edit(setOutcome)(o)}
            >
              {fr.outcomes[o]}
            </Button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm text-zinc-300">
          {fr.stats.duration}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <TextField
            id={`duration-${team}-min`}
            label={fr.stats.minutes}
            value={minutes}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            className="text-center tabular-nums"
            onChange={(e) =>
              edit(setMinutes)(e.target.value.replace(/\D/g, ""))
            }
          />
          <TextField
            id={`duration-${team}-sec`}
            label={fr.stats.seconds}
            value={seconds}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            className="text-center tabular-nums"
            onChange={(e) =>
              edit(setSeconds)(e.target.value.replace(/\D/g, ""))
            }
          />
        </div>
      </fieldset>
      <ErrorMessage code={error} />
      <Button type="submit" disabled={!valid || pending}>
        {fr.stats.saveResult}
      </Button>
      {saved && (
        <p role="status" className="text-center text-sm text-emerald-300">
          {fr.stats.resultSaved}
        </p>
      )}
    </form>
  );
}
