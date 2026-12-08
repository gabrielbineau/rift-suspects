"use client";

import { motion } from "motion/react";
import { rankByScore, type RoundScore } from "@/lib/game";
import { formatPoints } from "@/lib/format";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

/** General ranking of the room (every team together), with this round's points. */
export function Ranking({
  players,
  scores,
}: {
  players: PlayerRow[];
  scores: RoundScore[];
}) {
  const ranked = rankByScore(
    players.map((p) => ({ player: p, score: p.total_score })),
  );
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-2"
      data-testid="ranking"
    >
      <h3 className="text-lg font-semibold">{fr.scoring.ranking}</h3>
      <ol className="flex flex-col gap-1">
        {ranked.map(({ player, score, rank }, i) => {
          const round = scores.find((s) => s.playerId === player.id);
          return (
            <motion.li
              key={player.id}
              layout
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.08 }}
              className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2"
            >
              <span className="text-rift-300 w-6 text-center font-bold">
                {rank}
              </span>
              <span className="flex-1">{player.nickname}</span>
              {round && (
                <span className="text-ink-400 text-sm tabular-nums">
                  ({formatPoints(round.points)})
                </span>
              )}
              <span className="font-semibold tabular-nums">
                {fr.scoring.total(score)}
              </span>
            </motion.li>
          );
        })}
      </ol>
    </motion.section>
  );
}
