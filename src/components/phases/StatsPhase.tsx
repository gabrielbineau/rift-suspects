"use client";

import { useState } from "react";
import { submitStats, validateStats } from "@/app/actions/round-end";
import { StatsForm } from "@/components/stats/StatsForm";
import { StatsTable } from "@/components/stats/StatsTable";
import { TeamResultForm } from "@/components/stats/TeamResultForm";
import { WordChecklist } from "@/components/stats/WordChecklist";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import {
  missingTeamResults,
  teamsInPlay,
  type GameOutcome,
  type RoomFormat,
} from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { useMyRole } from "@/lib/hooks/useMyRole";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import {
  useRoundResults,
  type TeamResultRow,
} from "@/lib/hooks/useRoundResults";
import { fr } from "@/lib/i18n/fr";
import { roomFormat } from "@/lib/room";

interface StatsPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

const outcomeOf = (row: TeamResultRow): GameOutcome | null =>
  row.result === "win" || row.result === "loss" ? row.result : null;

/** STATS: everybody enters their stats; the host enters results and validates. */
export function StatsPhase({ room, players, me }: StatsPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const results = useRoundResults(roundData?.round.id ?? null);
  const myRole = useMyRole(roundData?.round.id ?? null, me.id);
  const isHost = room.host_id === me.user_id;
  const format = roomFormat(room);

  if (!results) return <p className="text-ink-400">{fr.common.loading}</p>;

  const myStats = results.stats.find((s) => s.player_id === me.id) ?? null;
  const entered = players.filter((p) =>
    results.stats.some((s) => s.player_id === p.id),
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">{fr.stats.title}</h2>

      <Card className="flex flex-col gap-3">
        <div>
          <h3 className="font-semibold">{fr.stats.myStats}</h3>
          <p className="text-sm text-ink-400">{fr.stats.myStatsHint}</p>
        </div>
        <StatsForm
          // Reset the form when the host corrects my stats.
          key={
            myStats
              ? `${myStats.kills}-${myStats.deaths}-${myStats.assists}-${myStats.damage}`
              : "empty"
          }
          idPrefix="my-stats"
          initial={myStats}
          onSubmit={(stats) => submitStats(room.code, stats)}
        />
        {myStats && (
          <p role="status" className="text-center text-sm text-emerald-300">
            {fr.stats.saved}
          </p>
        )}
      </Card>

      {myRole?.role === "chatterbox" && roundData && (
        <WordChecklist
          roomCode={room.code}
          roundId={roundData.round.id}
          gameStartedAt={roundData.round.game_started_at}
        />
      )}

      {isHost && (
        <HostResults room={room} format={format} teams={results.teams} />
      )}

      <Card className="flex flex-col gap-3">
        <h3 className="font-semibold">{fr.stats.recap}</h3>
        <p
          className="text-sm text-ink-300"
          data-testid="stats-progress"
          aria-live="polite"
        >
          {fr.stats.entered(entered, players.length)}
        </p>
        <StatsTable
          roomCode={room.code}
          format={format}
          players={players}
          results={results}
          canEdit={isHost}
        />
      </Card>

      {isHost ? (
        <ValidateButton
          roomCode={room.code}
          missingResults={
            missingTeamResults(
              format,
              results.teams.map((t) => ({
                team: t.team === "B" ? "B" : "A",
                outcome: outcomeOf(t),
                durationSeconds: t.duration_seconds,
              })),
            ).length > 0
          }
          missingStats={players.length - entered}
        />
      ) : (
        <p className="text-center text-ink-400">{fr.stats.waitingHost}</p>
      )}
    </div>
  );
}

function HostResults({
  room,
  format,
  teams,
}: {
  room: RoomRow;
  format: RoomFormat;
  teams: TeamResultRow[];
}) {
  const [sameGame, setSameGame] = useState(true);
  const shown =
    format === "duo" && sameGame ? ["A" as const] : teamsInPlay(format);

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h3 className="font-semibold">{fr.stats.teamResults}</h3>
        <p className="text-sm text-ink-400">{fr.stats.teamResultsHint}</p>
      </div>
      {format === "duo" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={sameGame}
            onChange={(e) => setSameGame(e.target.checked)}
            className="size-4 accent-rift-500"
          />
          {fr.stats.sameGame}
        </label>
      )}
      {shown.map((team) => {
        const row = teams.find((t) => t.team === team);
        return (
          <TeamResultForm
            // Reset when the stored result changes (prefill, "same game").
            key={`${team}-${row?.result}-${row?.duration_seconds}`}
            roomCode={room.code}
            team={team}
            showTeam={format === "duo" && !sameGame}
            row={row}
            sameGame={sameGame}
          />
        );
      })}
    </Card>
  );
}

function ValidateButton({
  roomCode,
  missingResults,
  missingStats,
}: {
  roomCode: string;
  missingResults: boolean;
  missingStats: number;
}) {
  const { run, pending, error } = useAction();
  return (
    <div className="flex flex-col gap-2">
      {missingResults && (
        <p className="text-center text-sm text-ink-400">
          {fr.errors.RESULTS_MISSING}
        </p>
      )}
      <ErrorMessage code={error} />
      <Button
        className="py-3"
        disabled={missingResults || pending}
        onClick={() => {
          if (
            missingStats > 0 &&
            !window.confirm(fr.stats.validateMissing(missingStats))
          )
            return;
          void run(() => validateStats(roomCode));
        }}
      >
        {fr.stats.validate}
      </Button>
    </div>
  );
}
