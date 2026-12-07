"use client";

import Link from "next/link";
import { useState } from "react";
import { LobbyPhase } from "@/components/phases/LobbyPhase";
import { useAnonymousSession } from "@/lib/hooks/useAnonymousSession";
import { usePresence } from "@/lib/hooks/usePresence";
import { useRoom, type PlayerRow, type RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";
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
  return (
    <>
      <RoomHeader room={room} onLeaving={onLeaving} />
      {room.phase === "LOBBY" ? (
        <LobbyPhase room={room} players={players} me={me} online={online} />
      ) : (
        <PhasePlaceholder room={room} />
      )}
    </>
  );
}

function Status({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-zinc-300">{text}</p>
      <Link href="/" className="text-sm text-violet-300 underline">
        {fr.common.backHome}
      </Link>
    </div>
  );
}
