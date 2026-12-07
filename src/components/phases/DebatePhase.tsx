"use client";

import { advancePhase } from "@/app/actions/game";
import { StatsTable } from "@/components/stats/StatsTable";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { Timer } from "@/components/ui/Timer";
import { useAction } from "@/lib/hooks/useAction";
import { usePhaseTimer } from "@/lib/hooks/usePhaseTimer";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { useRoundResults } from "@/lib/hooks/useRoundResults";
import { fr } from "@/lib/i18n/fr";
import { roomFormat } from "@/lib/room";

interface DebatePhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/** DEBATE: shared countdown from the server's `phase_ends_at`, and the stats. */
export function DebatePhase({ room, players, me }: DebatePhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const round = roundData?.round ?? null;
  const results = useRoundResults(round?.id ?? null);
  const left = usePhaseTimer(room.code, round?.phase_ends_at ?? null);
  const { run, pending, error } = useAction();
  const isHost = room.host_id === me.user_id;

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col items-center gap-3 text-center">
        <h2 className="text-xl font-semibold">{fr.debate.title}</h2>
        <Timer seconds={left} />
        <p className="text-sm text-zinc-400">{fr.debate.hint}</p>
      </Card>

      {results && (
        <Card>
          <StatsTable
            roomCode={room.code}
            format={roomFormat(room)}
            players={players}
            results={results}
            canEdit={false}
          />
        </Card>
      )}

      <ErrorMessage code={error} />

      {isHost && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            if (window.confirm(fr.debate.skipConfirm))
              void run(() => advancePhase(room.code, "END_DEBATE"));
          }}
        >
          {fr.debate.skip}
        </Button>
      )}
    </div>
  );
}
