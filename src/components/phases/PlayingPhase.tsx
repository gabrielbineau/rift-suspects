"use client";

import { useEffect, useState } from "react";
import { advancePhase, startGameClock } from "@/app/actions/game";
import { ChatterboxWordList } from "@/components/role/ChatterboxWordList";
import { DroidOrderList } from "@/components/role/DroidOrderList";
import { RoleDetails } from "@/components/role/RoleDetails";
import { BipolarStatus } from "@/components/role/BipolarStatus";
import { TwoFaceStatus } from "@/components/role/TwoFaceStatus";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { HoldToReveal } from "@/components/ui/HoldToReveal";
import {
  moodSwitchCount,
  parseSettings,
  switchCount,
  twoFaceSwitchSeconds,
} from "@/lib/game";
import { formatClock } from "@/lib/format";
import { useAction } from "@/lib/hooks/useAction";
import { useChatterboxWords } from "@/lib/hooks/useChatterboxWords";
import { useDroidOrders } from "@/lib/hooks/useDroidOrders";
import { useMyRole } from "@/lib/hooks/useMyRole";
import { useNow } from "@/lib/hooks/useNow";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { useSound } from "@/lib/hooks/useSound";
import { useWakeLock } from "@/lib/hooks/useWakeLock";
import { fr } from "@/lib/i18n/fr";

interface PlayingPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

const VIBRATION_PATTERN = [200, 100, 200];

/** PLAYING: game clock from "Top départ", secret role card and live secret info. */
export function PlayingPhase({ room, players, me }: PlayingPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const round = roundData?.round ?? null;
  const myRole = useMyRole(round?.id ?? null, me.id);
  const now = useNow();
  const { run, pending, error } = useAction();
  const isHost = room.host_id === me.user_id;
  const screenKeptOn = useWakeLock(true);
  const play = useSound();

  const startedAt = round?.game_started_at ?? null;
  const elapsed = startedAt
    ? (now - new Date(startedAt).getTime()) / 1000
    : null;

  const settings = parseSettings(room.settings);
  const switchSeconds = twoFaceSwitchSeconds(settings);
  const isDroid = myRole?.role === "droid";
  const twoFaceStart =
    myRole?.secret?.kind === "twoFace" ? myRole.secret.startMode : null;
  const bipolar = myRole?.secret?.kind === "bipolar" ? myRole.secret : null;
  const droid = useDroidOrders(round?.id ?? null, isDroid, startedAt);
  const isBavard = myRole?.role === "chatterbox";
  const bavard = useChatterboxWords(round?.id ?? null, isBavard, startedAt);

  // A Double-face or Bipolaire switch, a new Droid order or a new Bavard word
  // is a new secret event. The
  // alert stays generic (no role shown) until the player holds the card.
  const switches =
    twoFaceStart !== null && elapsed !== null
      ? switchCount(elapsed, switchSeconds)
      : 0;
  const moodSwitches = bipolar
    ? moodSwitchCount(bipolar.switchAtSeconds, elapsed)
    : 0;
  const eventKey = `${switches}:${moodSwitches}:${droid.orders.length}:${bavard.words.length}`;
  const ready =
    myRole !== null &&
    (!isDroid || droid.loaded) &&
    (!isBavard || bavard.loaded);
  const [acknowledged, setAcknowledged] = useState<string | null>(null);
  if (ready && acknowledged === null) setAcknowledged(eventKey);
  // Not while secrets reload (e.g. at the top départ): an empty list for a
  // moment is not a new event.
  const hasAlert = ready && acknowledged !== null && acknowledged !== eventKey;

  // Vibration does not exist on iPhone: the short, neutral sound is the alert
  // there (each player can turn it off, REGLES.md §4).
  useEffect(() => {
    if (!hasAlert) return;
    navigator.vibrate?.(VIBRATION_PATTERN);
    play("secret");
    // Only on a new event, not when the sound settings change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAlert, eventKey]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col items-center gap-2 text-center">
        <span className="text-sm tracking-wide text-ink-400 uppercase">
          {fr.playing.clockLabel}
        </span>
        {elapsed === null ? (
          <p className="text-lg text-ink-300">{fr.playing.notStarted}</p>
        ) : (
          <span
            data-testid="game-clock"
            className="font-mono text-6xl font-bold tabular-nums sm:text-7xl"
          >
            {formatClock(elapsed)}
          </span>
        )}
        {elapsed === null && (
          <p className="text-sm text-ink-400">
            {isHost ? fr.playing.hostStartHint : fr.playing.waitingStart}
          </p>
        )}
        {screenKeptOn && (
          <p className="text-xs text-ink-400" data-testid="wake-lock">
            {fr.playing.screenOn}
          </p>
        )}
      </Card>

      {hasAlert && (
        <p
          role="status"
          className="rounded-lg bg-amber-500/15 px-4 py-3 text-center font-medium text-amber-100"
        >
          {fr.playing.newSecret}
        </p>
      )}

      {myRole && (
        <HoldToReveal
          label={fr.playing.holdObjective}
          releaseHint={fr.reveal.release}
          highlight={hasAlert}
          onReveal={() => setAcknowledged(eventKey)}
          className="min-h-32"
        >
          <RoleDetails
            role={myRole.role}
            secret={myRole.secret}
            players={players}
            settings={settings}
          />
          {twoFaceStart !== null && (
            <TwoFaceStatus
              startMode={twoFaceStart}
              elapsedSeconds={elapsed}
              switchSeconds={switchSeconds}
            />
          )}
          {bipolar && (
            <BipolarStatus
              startMood={bipolar.startMood}
              switchAtSeconds={bipolar.switchAtSeconds}
              elapsedSeconds={elapsed}
            />
          )}
          {isDroid && (
            <DroidOrderList orders={droid.orders} gameStartedAt={startedAt} />
          )}
          {isBavard && (
            <ChatterboxWordList
              words={bavard.words}
              gameStartedAt={startedAt}
            />
          )}
        </HoldToReveal>
      )}

      <ErrorMessage code={error} />

      {isHost && (
        <div className="flex flex-col gap-3 sm:flex-row">
          {elapsed === null && (
            <Button
              className="flex-1 py-4 text-lg"
              disabled={pending}
              onClick={() => run(() => startGameClock(room.code))}
            >
              {fr.playing.start}
            </Button>
          )}
          <Button
            variant={elapsed === null ? "secondary" : "primary"}
            className="flex-1"
            disabled={pending}
            onClick={() => {
              if (window.confirm(fr.playing.endConfirm))
                void run(() => advancePhase(room.code, "END_GAME"));
            }}
          >
            {fr.playing.end}
          </Button>
        </div>
      )}
    </div>
  );
}
