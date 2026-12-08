"use client";

import { motion } from "motion/react";
import type { Award } from "@/lib/game";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

/** Fun end-of-game awards (REGLES.md §8). */
export function AwardList({
  awards,
  players,
}: {
  awards: Award[];
  players: PlayerRow[];
}) {
  const nicknames = (ids: string[]) =>
    ids
      .map((id) => players.find((p) => p.id === id)?.nickname)
      .filter((name): name is string => !!name)
      .join(", ");
  return (
    <section className="flex flex-col gap-3" data-testid="awards">
      <h3 className="text-lg font-semibold">{fr.finished.awards}</h3>
      {awards.length === 0 ? (
        <p className="text-sm text-ink-400">{fr.finished.noAwards}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {awards.map((award, i) => {
            const text = fr.finished.award[award.id];
            return (
              <motion.li
                key={award.id}
                initial={{ opacity: 0, rotateX: -60 }}
                animate={{ opacity: 1, rotateX: 0 }}
                transition={{ delay: 1.2 + i * 0.15, duration: 0.45 }}
                className="flex flex-col gap-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                data-testid="award"
              >
                <span className="text-xs text-rift-300 uppercase">
                  {text.title}
                </span>
                <span className="font-semibold">
                  {nicknames(award.playerIds)}
                </span>
                <span className="text-sm text-ink-400">
                  {text.detail(award.value, award.outOf ?? 0)}
                </span>
              </motion.li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
