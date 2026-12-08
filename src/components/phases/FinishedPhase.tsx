"use client";

import { replayGame } from "@/app/actions/game";
import { AwardList } from "@/components/finished/AwardList";
import { HistoryTable } from "@/components/finished/HistoryTable";
import { Podium } from "@/components/finished/Podium";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { gameAwards } from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { useGameHistory, type HistoryRound } from "@/lib/hooks/useGameHistory";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

interface FinishedPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/** Points of every player over the whole game. */
function gameTotals(rounds: HistoryRound[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const round of rounds)
    for (const s of round.scores)
      totals.set(s.playerId, (totals.get(s.playerId) ?? 0) + s.points);
  return totals;
}

/** FINISHED: podium, fun awards, round history, and « Rejouer » for the host. */
export function FinishedPhase({ room, players, me }: FinishedPhaseProps) {
  const history = useGameHistory(room.id);
  const isHost = room.host_id === me.user_id;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold">{fr.finished.title}</h2>
        {history.status === "ready" && (
          <p className="text-sm text-zinc-400">
            {fr.finished.roundsPlayed(history.rounds.length)}
          </p>
        )}
      </header>

      {history.status === "loading" && (
        <p className="text-zinc-400">{fr.finished.loading}</p>
      )}
      {history.status === "error" && (
        <p className="text-red-300">{fr.finished.error}</p>
      )}
      {history.status === "ready" && (
        <Summary players={players} rounds={history.rounds} />
      )}

      <ReplayControls roomCode={room.code} isHost={isHost} />
    </div>
  );
}

function Summary({
  players,
  rounds,
}: {
  players: PlayerRow[];
  rounds: HistoryRound[];
}) {
  const totals = gameTotals(rounds);
  const awards = gameAwards(
    rounds.map((r) => ({ roles: r.scores, guesses: r.guesses })),
  );
  return (
    <>
      <Podium players={players} totals={totals} />
      <AwardList awards={awards} players={players} />
      <HistoryTable players={players} rounds={rounds} totals={totals} />
    </>
  );
}

function ReplayControls({
  roomCode,
  isHost,
}: {
  roomCode: string;
  isHost: boolean;
}) {
  const { run, pending, error } = useAction();
  if (!isHost)
    return (
      <p className="text-center text-zinc-400">{fr.finished.waitingHost}</p>
    );
  return (
    <div className="flex flex-col gap-2">
      <Button
        className="py-3"
        disabled={pending}
        onClick={() => {
          if (window.confirm(fr.finished.replayConfirm))
            void run(() => replayGame(roomCode));
        }}
      >
        {fr.finished.replay}
      </Button>
      <p className="text-center text-sm text-zinc-400">
        {fr.finished.replayHint}
      </p>
      <ErrorMessage code={error} />
    </div>
  );
}
