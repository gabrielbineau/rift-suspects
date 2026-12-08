import { PHASES, type Phase, type RoomFormat } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

/** Format of a room row (the column is checked by the database). */
export function roomFormat(room: { format: string }): RoomFormat {
  return room.format === "duo" ? "duo" : "single";
}

export const isPhase = (value: string): value is Phase =>
  (PHASES as readonly string[]).includes(value);

/** French name of a room phase (the raw value if it is unknown). */
export function phaseLabel(phase: string): string {
  return isPhase(phase) ? fr.room.phases[phase] : phase;
}
