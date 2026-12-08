import type { RoomRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";
import { phaseLabel } from "@/lib/room";
import { Card } from "@/components/ui/Card";

/** Fallback for a phase this client does not know. */
export function PhasePlaceholder({ room }: { room: RoomRow }) {
  return (
    <Card className="text-center">
      <h2 className="text-xl font-semibold">{phaseLabel(room.phase)}</h2>
      <p className="mt-2 text-ink-400">{fr.room.phaseSoon}</p>
    </Card>
  );
}
