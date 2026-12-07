import { PHASES, type Phase } from "@/lib/game";
import type { RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";
import { Card } from "@/components/ui/Card";

const isPhase = (value: string): value is Phase =>
  (PHASES as readonly string[]).includes(value);

/** Phases after the lobby arrive in phase 4 and 5 of the roadmap. */
export function PhasePlaceholder({ room }: { room: RoomRow }) {
  return (
    <Card className="text-center">
      <h2 className="text-xl font-semibold">
        {isPhase(room.phase) ? fr.room.phases[room.phase] : room.phase}
      </h2>
      <p className="mt-2 text-zinc-400">{fr.room.phaseSoon}</p>
    </Card>
  );
}
