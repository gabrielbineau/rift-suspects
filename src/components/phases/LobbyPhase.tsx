"use client";

import { useState } from "react";
import { balanceRoomTeams } from "@/app/actions/lobby";
import { startRound } from "@/app/actions/game";
import { LobbyStatusBar } from "@/components/lobby/LobbyStatusBar";
import { SettingsPanel } from "@/components/lobby/SettingsPanel";
import { SettingsSummary } from "@/components/lobby/SettingsSummary";
import { TeamColumn } from "@/components/lobby/TeamColumn";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import {
  DEFAULT_SETTINGS,
  lobbyStatus,
  roomSettingsSchema,
  TEAM_IDS,
  teamsInPlay,
  type Player,
  type RoomSettings,
  type TeamId,
} from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

interface LobbyPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
  online: ReadonlySet<string>;
}

const isTeam = (value: string): value is TeamId =>
  (TEAM_IDS as readonly string[]).includes(value);

/** Settings stored in the room, with the `format` column as the source of truth. */
export function roomSettings(room: RoomRow): RoomSettings {
  const parsed = roomSettingsSchema.safeParse(room.settings);
  const settings = parsed.success ? parsed.data : DEFAULT_SETTINGS;
  return { ...settings, format: room.format === "duo" ? "duo" : "single" };
}

/** LOBBY phase: teams, readiness, settings and the host's "start" button. */
export function LobbyPhase({ room, players, me, online }: LobbyPhaseProps) {
  const { run, pending, error } = useAction();
  // Unsaved settings would not be used by the round (e.g. ARAM picked but not
  // saved: the round would be dealt, and the Droid ordered, in Draft).
  const [unsaved, setUnsaved] = useState(false);
  const settings = roomSettings(room);
  const isHost = room.host_id === me.user_id;
  const enginePlayers: Player[] = players.flatMap((p) =>
    isTeam(p.team) ? [{ id: p.id, nickname: p.nickname, team: p.team }] : [],
  );
  const status = lobbyStatus(enginePlayers, settings);
  const shownTeams = TEAM_IDS.filter(
    (team) =>
      teamsInPlay(settings.format).includes(team) ||
      enginePlayers.some((p) => p.team === team),
  );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-400">{fr.lobby.shareHint}</p>
      <LobbyStatusBar status={status} />

      <div
        className={`grid gap-4 ${shownTeams.length > 1 ? "sm:grid-cols-2" : ""}`}
      >
        {shownTeams.map((team) => (
          <TeamColumn
            key={team}
            team={team}
            roomCode={room.code}
            format={settings.format}
            players={players.filter((p) => p.team === team)}
            me={me}
            isHost={isHost}
            hostUserId={room.host_id}
            online={online}
            run={run}
            pending={pending}
          />
        ))}
      </div>

      <ErrorMessage code={error} />

      {isHost && unsaved && (
        <p className="text-sm text-amber-300">{fr.lobby.unsavedSettings}</p>
      )}

      {isHost ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            onClick={() => run(() => startRound(room.code))}
            disabled={!status.ready || unsaved || pending}
            className="flex-1"
          >
            {fr.lobby.start}
          </Button>
          {settings.format === "duo" && (
            <Button
              variant="secondary"
              onClick={() => run(() => balanceRoomTeams(room.code))}
              disabled={pending}
            >
              {fr.lobby.balance}
            </Button>
          )}
        </div>
      ) : (
        <p className="text-center text-ink-400">{fr.lobby.waitingForHost}</p>
      )}

      {isHost ? (
        <SettingsPanel
          roomCode={room.code}
          settings={settings}
          onDirtyChange={setUnsaved}
        />
      ) : (
        <SettingsSummary settings={settings} />
      )}
    </div>
  );
}
