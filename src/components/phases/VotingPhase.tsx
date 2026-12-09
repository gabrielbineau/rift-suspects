"use client";

import { useState } from "react";
import { StatsTable } from "@/components/stats/StatsTable";
import { Card } from "@/components/ui/Card";
import { Timer } from "@/components/ui/Timer";
import { BallotForm } from "@/components/voting/BallotForm";
import { VoteProgress } from "@/components/voting/VoteProgress";
import { activeRolesOf, parseSettings } from "@/lib/game";
import { usePhaseTimer } from "@/lib/hooks/usePhaseTimer";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { useRoundResults } from "@/lib/hooks/useRoundResults";
import { fr } from "@/lib/i18n/fr";
import { roomFormat } from "@/lib/room";

interface VotingPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/**
 * VOTING: the team debates with its stats on screen (no separate debate
 * phase), guesses the role of each teammate, then the ballot is locked.
 */
export function VotingPhase({ room, players, me }: VotingPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const left = usePhaseTimer(room.code, roundData?.round.phase_ends_at ?? null);
  const results = useRoundResults(roundData?.round.id ?? null);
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
            <p className="text-sm text-ink-400">{fr.voting.hint}</p>
            <BallotForm
              roomCode={room.code}
              teammates={teammates}
              activeRoles={activeRolesOf(settings)}
              ruleChecks={settings.votedRuleChecks}
              onLocked={() => setLockedHere(true)}
            />
          </>
        )}
      </Card>

      {results && (
        <Card className="flex flex-col gap-3">
          <h3 className="font-semibold">{fr.stats.teamStats}</h3>
          <StatsTable
            roomCode={room.code}
            format={roomFormat(room)}
            players={players}
            results={results}
            canEdit={false}
            team={me.team}
            showLeaders
          />
        </Card>
      )}

      <VoteProgress players={players} votedIds={votedIds} />
    </div>
  );
}
