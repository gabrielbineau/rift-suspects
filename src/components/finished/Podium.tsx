"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import { podium, rankByScore } from "@/lib/game";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { useSound } from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";

const PLACE_STYLES: Record<number, string> = {
  1: "border-amber-300/60 bg-amber-300/10 text-amber-200",
  2: "border-ink-300/50 bg-ink-300/10 text-ink-100",
  3: "border-orange-400/50 bg-orange-400/10 text-orange-200",
};

/** Players ranked 1st to 3rd over the whole game (ties share a place). */
export function Podium({
  players,
  totals,
}: {
  players: PlayerRow[];
  totals: ReadonlyMap<string, number>;
}) {
  const play = useSound();
  useEffect(() => play("victory"), [play]);
  const top = podium(
    rankByScore(
      players.map((p) => ({ player: p, score: totals.get(p.id) ?? 0 })),
    ),
  );
  return (
    <section className="flex flex-col gap-3" data-testid="podium">
      <h3 className="text-lg font-semibold">{fr.finished.podium}</h3>
      <ol className="flex flex-col gap-2">
        {top.map(({ player, score, rank }, i) => (
          <motion.li
            key={player.id}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 220,
              damping: 16,
              // Third place first, the winner last.
              delay: (top.length - 1 - i) * 0.35,
            }}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${PLACE_STYLES[rank] ?? ""}`}
          >
            <span className="w-10 text-lg font-bold">
              {fr.finished.place(rank)}
            </span>
            <span className="flex-1 text-lg font-semibold">
              {player.nickname}
            </span>
            <span className="font-semibold tabular-nums">
              {fr.scoring.total(score)}
            </span>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
