"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DebatePhase } from "@/components/phases/DebatePhase";
import { FinishedPhase } from "@/components/phases/FinishedPhase";
import { LobbyPhase } from "@/components/phases/LobbyPhase";
import { PlayingPhase } from "@/components/phases/PlayingPhase";
import { RevealPhase } from "@/components/phases/RevealPhase";
import { ScoringPhase } from "@/components/phases/ScoringPhase";
import { StatsPhase } from "@/components/phases/StatsPhase";
import { VotingPhase } from "@/components/phases/VotingPhase";
import { useAnonymousSession } from "@/lib/hooks/useAnonymousSession";
import { usePresence } from "@/lib/hooks/usePresence";
import { useRoom, type PlayerRow, type RoomRow } from "@/lib/hooks/useRoom";
import { useSound } from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";
import { phaseLabel } from "@/lib/room";
import { JoinRoomForm } from "./JoinRoomForm";
import { PhasePlaceholder } from "./PhasePlaceholder";
import { RoomHeader } from "./RoomHeader";

/** Entry point of a room: signs in, loads the room, then shows the current phase. */
export function RoomView({ code }: { code: string }) {
  const session = useAnonymousSession();
  if (session.status === "loading")
    return <Status text={fr.common.signingIn} />;
  if (session.status === "error")
    return <Status text={fr.common.signInFailed} />;
  return <RoomForUser code={code} userId={session.userId} />;
}

function RoomForUser({ code, userId }: { code: string; userId: string }) {
  const { state, reload } = useRoom(code, userId);
  const [leaving, setLeaving] = useState(false);
  if (leaving) return <Status text={fr.common.loading} />;
  switch (state.status) {
    case "loading":
      return <Status text={fr.common.loading} />;
    case "error":
      return <Status text={fr.errors.UNKNOWN} />;
    case "outside":
      return state.kicked ? (
        <Status text={fr.room.kicked} />
      ) : (
        <JoinRoomForm code={code} onJoined={reload} />
      );
    case "ready":
      return (
        <Room
          room={state.room}
          players={state.players}
          me={state.me}
          onLeaving={setLeaving}
        />
      );
  }
}

function Room({
  room,
  players,
  me,
  onLeaving,
}: {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
  onLeaving: (leaving: boolean) => void;
}) {
  const online = usePresence(room.id, me.id);
  const phaseRef = useRef<HTMLDivElement>(null);
  const play = useSound();
  usePhaseChange(room.phase, () => {
    play("phase");
    // The old phase's content is gone: start keyboard and screen reader
    // users at the top of the new one.
    phaseRef.current?.focus();
  });
  return (
    <>
      <RoomHeader room={room} onLeaving={onLeaving} />
      {/* Announced by screen readers each time the phase changes. */}
      <p className="sr-only" aria-live="polite" data-testid="phase-announcer">
        {fr.room.phaseAnnounce(phaseLabel(room.phase))}
      </p>
      {/* Each phase slides in. No exit animation, so two phases never share the page. */}
      <motion.div
        ref={phaseRef}
        tabIndex={-1}
        className="outline-none"
        key={`${room.phase}-${room.current_round}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <CurrentPhase room={room} players={players} me={me} online={online} />
      </motion.div>
    </>
  );
}

/** Calls `onChange` when the phase changes (not when the page opens). */
function usePhaseChange(phase: string, onChange: () => void) {
  const previous = useRef(phase);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => {
    if (previous.current === phase) return;
    previous.current = phase;
    latest.current();
  }, [phase]);
}

function CurrentPhase({
  room,
  players,
  me,
  online,
}: {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
  online: ReadonlySet<string>;
}) {
  switch (room.phase) {
    case "LOBBY":
      return (
        <LobbyPhase room={room} players={players} me={me} online={online} />
      );
    case "REVEAL":
      return <RevealPhase room={room} players={players} me={me} />;
    case "PLAYING":
      return <PlayingPhase room={room} players={players} me={me} />;
    case "STATS":
      return <StatsPhase room={room} players={players} me={me} />;
    case "DEBATE":
      return <DebatePhase room={room} players={players} me={me} />;
    case "VOTING":
      return <VotingPhase room={room} players={players} me={me} />;
    case "SCORING":
      return <ScoringPhase room={room} players={players} me={me} />;
    case "FINISHED":
      return <FinishedPhase room={room} players={players} me={me} />;
    default:
      return <PhasePlaceholder room={room} />;
  }
}

function Status({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-ink-300">{text}</p>
      <Link href="/" className="text-sm text-rift-300 underline">
        {fr.common.backHome}
      </Link>
    </div>
  );
}
