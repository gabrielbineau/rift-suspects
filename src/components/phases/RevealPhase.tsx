"use client";

import { useState } from "react";
import { advancePhase, markRoleSeen } from "@/app/actions/game";
import { RoleDetails } from "@/components/role/RoleDetails";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { HoldToReveal } from "@/components/ui/HoldToReveal";
import { parseSettings } from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { useMyRole } from "@/lib/hooks/useMyRole";
import type { PlayerRow, RoomRow } from "@/lib/hooks/useRoom";
import { useRound } from "@/lib/hooks/useRound";
import { fr } from "@/lib/i18n/fr";

interface RevealPhaseProps {
  room: RoomRow;
  players: PlayerRow[];
  me: PlayerRow;
}

/** REVEAL: hold to see your secret role, then "J'ai vu". */
export function RevealPhase({ room, players, me }: RevealPhaseProps) {
  const roundData = useRound(room.id, room.current_round);
  const myRole = useMyRole(roundData?.round.id ?? null, me.id);
  const { run, pending, error } = useAction();
  const [revealedOnce, setRevealedOnce] = useState(false);
  const isHost = room.host_id === me.user_id;

  const seenIds = new Set(
    (roundData?.progress ?? [])
      .filter((p) => p.step === "REVEAL")
      .map((p) => p.player_id),
  );
  const iHaveSeen = seenIds.has(me.id);

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{fr.reveal.title}</h2>
        {myRole ? (
          <HoldToReveal
            label={fr.reveal.hold}
            hint={fr.reveal.holdHint}
            releaseHint={fr.reveal.release}
            onReveal={() => setRevealedOnce(true)}
          >
            <RoleDetails
              role={myRole.role}
              secret={myRole.secret}
              players={players}
              settings={parseSettings(room.settings)}
            />
          </HoldToReveal>
        ) : (
          <p className="text-ink-400">{fr.reveal.loading}</p>
        )}
        {iHaveSeen ? (
          <p className="text-center text-emerald-300">{fr.reveal.seenDone}</p>
        ) : (
          <Button
            onClick={() => run(() => markRoleSeen(room.code))}
            disabled={!revealedOnce || pending}
          >
            {fr.reveal.seen}
          </Button>
        )}
      </Card>

      <p
        className="text-center text-ink-300"
        data-testid="reveal-progress"
        aria-live="polite"
      >
        {fr.reveal.progress(seenIds.size, players.length)}
      </p>

      <ErrorMessage code={error} />

      {isHost && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            if (window.confirm(fr.reveal.forceConfirm))
              void run(() => advancePhase(room.code, "END_REVEAL"));
          }}
        >
          {fr.reveal.force}
        </Button>
      )}
    </div>
  );
}
