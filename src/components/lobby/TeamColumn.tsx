"use client";

import { chooseTeam, kickPlayer, movePlayer } from "@/app/actions/lobby";
import { Button } from "@/components/ui/Button";
import { TEAM_MAX_PLAYERS, type RoomFormat, type TeamId } from "@/lib/game";
import type { ActionResult } from "@/lib/server/action-result";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

interface TeamColumnProps {
  team: TeamId;
  roomCode: string;
  format: RoomFormat;
  players: PlayerRow[];
  me: PlayerRow;
  isHost: boolean;
  hostUserId: string;
  online: ReadonlySet<string>;
  run: (action: () => Promise<ActionResult>) => Promise<ActionResult>;
  pending: boolean;
}

const otherTeam = (team: TeamId): TeamId => (team === "A" ? "B" : "A");

/** One team of the lobby, with join / move / kick buttons. */
export function TeamColumn({
  team,
  roomCode,
  format,
  players,
  me,
  isHost,
  hostUserId,
  online,
  run,
  pending,
}: TeamColumnProps) {
  const isDuo = format === "duo";
  const full = players.length >= TEAM_MAX_PLAYERS;
  const canJoin = isDuo && me.team !== team && !full;

  return (
    <section
      data-testid={`team-${team}`}
      className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-4"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {isDuo ? fr.lobby.team(team) : fr.lobby.players}{" "}
          <span className="text-sm font-normal text-zinc-400">
            {players.length}/{TEAM_MAX_PLAYERS}
          </span>
        </h2>
        {canJoin && (
          <Button
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() => run(() => chooseTeam(roomCode, team))}
          >
            {fr.lobby.joinTeam}
          </Button>
        )}
      </header>

      {players.length === 0 ? (
        <p className="text-sm text-zinc-500">{fr.lobby.empty}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {players.map((p) => {
            const isOnline = online.has(p.id);
            const isMe = p.id === me.id;
            return (
              <li
                key={p.id}
                data-testid="player"
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5"
              >
                <span
                  aria-label={isOnline ? fr.common.online : fr.common.offline}
                  title={isOnline ? fr.common.online : fr.common.offline}
                  className={`size-2.5 shrink-0 rounded-full ${isOnline ? "bg-emerald-400" : "bg-zinc-600"}`}
                />
                <span className="truncate font-medium">{p.nickname}</span>
                {isMe && (
                  <span className="text-xs text-zinc-400">
                    ({fr.common.you})
                  </span>
                )}
                {p.user_id === hostUserId && (
                  <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-xs text-amber-300">
                    {fr.common.host}
                  </span>
                )}
                {isHost && (
                  <span className="ml-auto flex gap-1">
                    {isDuo && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        aria-label={fr.lobby.moveToLabel(
                          p.nickname,
                          otherTeam(team),
                        )}
                        onClick={() =>
                          run(() => movePlayer(roomCode, p.id, otherTeam(team)))
                        }
                      >
                        {fr.lobby.moveTo(otherTeam(team))}
                      </Button>
                    )}
                    {!isMe && (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={pending}
                        onClick={() => {
                          if (
                            window.confirm(fr.lobby.kickConfirm(p.nickname))
                          ) {
                            void run(() => kickPlayer(roomCode, p.id));
                          }
                        }}
                      >
                        {fr.lobby.kick}
                      </Button>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
