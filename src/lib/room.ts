import type { RoomFormat } from "@/lib/game";

/** Format of a room row (the column is checked by the database). */
export function roomFormat(room: { format: string }): RoomFormat {
  return room.format === "duo" ? "duo" : "single";
}
