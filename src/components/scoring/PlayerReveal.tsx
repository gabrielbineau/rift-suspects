"use client";

import { motion, type Variants } from "motion/react";
import { CountUp } from "@/components/motion/CountUp";
import { getRole, type RoleGuess, type RoundScore } from "@/lib/game";
import { formatPoints } from "@/lib/format";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

interface PlayerRevealProps {
  player: PlayerRow;
  score: RoundScore;
  /** Votes about this player. */
  received: RoleGuess[];
  players: PlayerRow[];
  /** Plays the step-by-step animation (the newest card only). */
  animate: boolean;
}

/** Steps of a card: header, role, votes, points, one after the other. */
const card: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.35,
      when: "beforeChildren",
      staggerChildren: 0.9,
    },
  },
};
const step: Variants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};
const roleStep: Variants = {
  hidden: { opacity: 0, scale: 1.6, filter: "blur(8px)" },
  shown: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { type: "spring", stiffness: 260, damping: 18 },
  },
};

/** One player's reveal: real role, then what teammates voted, then points. */
export function PlayerReveal({
  player,
  score,
  received,
  players,
  animate,
}: PlayerRevealProps) {
  const teammates = players.filter(
    (p) => p.team === player.team && p.id !== player.id,
  );
  return (
    <motion.article
      variants={card}
      initial={animate ? "hidden" : false}
      animate="shown"
      className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-ink-900/70 p-4 shadow-xl shadow-black/30"
      data-testid="player-reveal"
    >
      <motion.header
        variants={step}
        className="flex items-baseline justify-between gap-2"
      >
        <h3 className="text-lg font-semibold">{player.nickname}</h3>
        <span className="text-xs text-ink-400 uppercase">
          {fr.scoring.realRole}
        </span>
      </motion.header>
      <motion.p
        variants={roleStep}
        className="w-fit text-rift-gradient text-3xl font-black"
        data-testid="revealed-role"
      >
        {getRole(score.role).name}
      </motion.p>

      <motion.div variants={step} className="flex flex-col gap-1">
        <span className="text-xs text-ink-400 uppercase">
          {fr.scoring.guessedBy}
        </span>
        <ul className="flex flex-col gap-0.5 text-sm">
          {teammates.map((t) => {
            const guess = received.find((g) => g.voterId === t.id);
            const right = guess?.guessedRole === score.role;
            return (
              <li key={t.id} className="flex justify-between gap-2">
                <span className="text-ink-300">{t.nickname}</span>
                <span
                  className={
                    !guess
                      ? "text-ink-400 italic"
                      : right
                        ? "text-emerald-300"
                        : "text-ink-100"
                  }
                >
                  {guess ? getRole(guess.guessedRole).name : fr.scoring.noVote}
                  {right && " ✔"}
                </span>
              </li>
            );
          })}
        </ul>
      </motion.div>

      <motion.div variants={step} className="flex flex-col gap-1">
        <span className="text-xs text-ink-400 uppercase">
          {fr.scoring.points}
        </span>
        {score.breakdown.length === 0 ? (
          <p className="text-sm text-ink-400">{fr.scoring.noPoints}</p>
        ) : (
          <ul className="flex flex-col gap-0.5 text-sm">
            {score.breakdown.map((line) => (
              <li key={line.key} className="flex justify-between gap-2">
                <span className="text-ink-300">
                  {fr.scoring.line(fr.scoreLines[line.key], line.count)}
                  {line.words && (
                    <span className="text-ink-400">
                      {" "}
                      (
                      {fr.stats.wordsCount(
                        line.words.said,
                        line.words.received,
                      )}
                      )
                    </span>
                  )}
                </span>
                <span className="tabular-nums">
                  {formatPoints(line.points)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p
          className="mt-1 flex justify-between border-t border-white/10 pt-1 font-semibold"
          data-testid="round-points"
        >
          <span>{fr.scoring.roundTotal}</span>
          <span className="tabular-nums">
            {animate ? (
              <CountUp value={score.points} format={formatPoints} delay={0.3} />
            ) : (
              formatPoints(score.points)
            )}
          </span>
        </p>
      </motion.div>
    </motion.article>
  );
}
