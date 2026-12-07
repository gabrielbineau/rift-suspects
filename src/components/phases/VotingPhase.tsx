"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Timer } from "@/components/ui/Timer";
import { BallotForm } from "@/components/voting/BallotForm";
import { VoteProgress } from "@/components/voting/VoteProgress";
import { parseSettings } from "@/lib/game";
import { usePhaseTimer } from "@/lib/hooks/usePhaseTimer";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { fr } from "@/lib/i18n/fr";

interface VotingPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/** VOTING: guess the role of each teammate, then the ballot is locked. */
export function VotingPhase({ room, players, me }: VotingPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const left = usePhaseTimer(room.code, roundData?.round.phase_ends_at ?? null);
  const [lockedHere, setLockedHere] = useState(false);
  const settings = parseSettings(room.settings);

  const votedIds = new Set(
    (roundData?.progress ?? [])
      .filter((p) => p.step === "VOTING")
      .map((p) => p.player_id),
  );
  const locked = lockedHere || votedIds.has(me.id);
  const teammates = players.filter((p) => p.team === me.team && p.id !== me.id);

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col items-center gap-3 text-center">
        <h2 className="text-xl font-semibold">{fr.voting.title}</h2>
        <Timer seconds={left} />
      </Card>

      <Card className="flex flex-col gap-4">
        {locked ? (
          <p className="text-center text-emerald-300" role="status">
            {fr.voting.locked}
          </p>
        ) : (
          <>
            <p className="text-sm text-zinc-400">{fr.voting.hint}</p>
            <BallotForm
              roomCode={room.code}
              teammates={teammates}
              activeRoles={settings.activeRoles}
              ruleChecks={settings.votedRuleChecks}
              onLocked={() => setLockedHere(true)}
            />
          </>
        )}
      </Card>

      <VoteProgress players={players} votedIds={votedIds} />
    </div>
  );
}
