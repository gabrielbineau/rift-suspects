"use client";

import { useEffect, useState } from "react";
import { advancePhase, startRound } from "@/app/actions/game";
import { GameModePicker } from "@/components/lobby/GameModePicker";
import { PlayerReveal } from "@/components/scoring/PlayerReveal";
import { Ranking } from "@/components/scoring/Ranking";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import {
  lobbyStatus,
  parseSettings,
  TEAM_IDS,
  withGameMode,
  type GameMode,
  type Player,
  type TeamId,
} from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { useRoundScores } from "@/lib/hooks/useRoundScores";
import { useSound } from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";

interface ScoringPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/** Time each player's card stays alone before the next one is revealed. */
const NEXT_PLAYER_MS = 5000;

/** SCORING: player-by-player reveal (role, votes, points), then the ranking. */
export function ScoringPhase({ room, players, me }: ScoringPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const round = roundData?.round ?? null;
  const data = useRoundScores(round?.id ?? null, round?.phase ?? null);
  const [shown, setShown] = useState(1);
  const isHost = room.host_id === me.user_id;
  const totalRounds = parseSettings(room.settings).rounds;

  // Team A first, then team B, each in order of arrival.
  const order = data
    ? [...players]
        .sort((a, b) => a.team.localeCompare(b.team))
        .filter((p) => data.scores.some((s) => s.playerId === p.id))
    : [];
  const allShown = shown >= order.length;
  const play = useSound();
  const ready = data !== null;

  // One sound per revealed card.
  useEffect(() => {
    if (ready) play("reveal");
  }, [ready, shown, play]);

  useEffect(() => {
    if (!data || allShown) return;
    const id = setTimeout(() => setShown((n) => n + 1), NEXT_PLAYER_MS);
    return () => clearTimeout(id);
  }, [data, allShown, shown]);

  if (!data) return <p className="text-ink-400">{fr.scoring.loading}</p>;

  // Newest card on top, so nobody has to scroll during the reveal.
  const revealed = order.slice(0, shown).reverse();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{fr.scoring.title}</h2>
        <p className="text-sm text-ink-400">
          {fr.scoring.roundOf(room.current_round, totalRounds)}
        </p>
      </header>

      {allShown ? (
        <>
          <Ranking players={players} scores={data.scores} />
          <HostControls
            room={room}
            players={players}
            isHost={isHost}
            canContinue={room.current_round < totalRounds}
          />
        </>
      ) : (
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => setShown((n) => n + 1)}
          >
            {fr.scoring.next}
          </Button>
          <Button
            variant="ghost"
            className="flex-1"
            onClick={() => setShown(order.length)}
          >
            {fr.scoring.showAll}
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {revealed.map((player, i) => {
          const score = data.scores.find((s) => s.playerId === player.id);
          if (!score) return null;
          return (
            <PlayerReveal
              key={player.id}
              player={player}
              score={score}
              received={data.guesses.filter((g) => g.targetId === player.id)}
              players={players}
              animate={i === 0 && !allShown}
            />
          );
        })}
      </div>
    </div>
  );
}

const isTeam = (value: string): value is TeamId =>
  (TEAM_IDS as readonly string[]).includes(value);

function HostControls({
  room,
  players,
  isHost,
  canContinue,
}: {
  room: RoomRow;
  players: PlayerRow[];
  isHost: boolean;
  canContinue: boolean;
}) {
  const { run, pending, error } = useAction();
  const settings = parseSettings(room.settings);
  // The host picks the mode of the next round (REGLES.md §2): the current one by default.
  const [mode, setMode] = useState<GameMode>(settings.gameMode);
  const enginePlayers: Player[] = players.flatMap((p) =>
    isTeam(p.team) ? [{ id: p.id, nickname: p.nickname, team: p.team }] : [],
  );
  const roles = lobbyStatus(enginePlayers, withGameMode(settings, mode)).roles;
  if (!isHost)
    return <p className="text-center text-ink-400">{fr.scoring.waitingHost}</p>;
  return (
    <div className="flex flex-col gap-2">
      {!canContinue && (
        <p className="text-center text-sm text-ink-400">
          {fr.scoring.lastRound}
        </p>
      )}
      {canContinue && (
        <GameModePicker
          name="next-round-game-mode"
          legend={fr.scoring.nextRoundMode}
          value={mode}
          onChange={setMode}
        />
      )}
      {canContinue && !roles.valid && (
        <p className="text-sm text-rose-300">
          {fr.lobby.rolesStatus(roles.needed, roles.available)}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        {canContinue && (
          <Button
            className="flex-1 py-3"
            disabled={pending || !roles.valid}
            onClick={() => void run(() => startRound(room.code, mode))}
          >
            {fr.scoring.nextRound}
          </Button>
        )}
        <Button
          variant={canContinue ? "secondary" : "primary"}
          className="flex-1 py-3"
          disabled={pending}
          onClick={() => {
            if (!canContinue || window.confirm(fr.scoring.finishConfirm))
              void run(() => advancePhase(room.code, "FINISH"));
          }}
        >
          {fr.scoring.finish}
        </Button>
      </div>
      <ErrorMessage code={error} />
    </div>
  );
}
