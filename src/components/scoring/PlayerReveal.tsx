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
  const step = (delay: string) => (animate ? `animate-reveal ${delay}` : "");

  return (
    <article
      className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-4"
      data-testid="player-reveal"
    >
      <header
        className={`flex items-baseline justify-between gap-2 ${step("")}`}
      >
        <h3 className="text-lg font-semibold">{player.nickname}</h3>
        <span className="text-xs text-zinc-400 uppercase">
          {fr.scoring.realRole}
        </span>
      </header>
      <p
        className={`text-2xl font-bold text-violet-200 ${step("[animation-delay:0.4s]")}`}
        data-testid="revealed-role"
      >
        {getRole(score.role).name}
      </p>

      <div className={`flex flex-col gap-1 ${step("[animation-delay:1.4s]")}`}>
        <span className="text-xs text-zinc-400 uppercase">
          {fr.scoring.guessedBy}
        </span>
        <ul className="flex flex-col gap-0.5 text-sm">
          {teammates.map((t) => {
            const guess = received.find((g) => g.voterId === t.id);
            const right = guess?.guessedRole === score.role;
            return (
              <li key={t.id} className="flex justify-between gap-2">
                <span className="text-zinc-300">{t.nickname}</span>
                <span
                  className={
                    !guess
                      ? "text-zinc-500 italic"
                      : right
                        ? "text-emerald-300"
                        : "text-zinc-100"
                  }
                >
                  {guess ? getRole(guess.guessedRole).name : fr.scoring.noVote}
                  {right && " ✔"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={`flex flex-col gap-1 ${step("[animation-delay:2.4s]")}`}>
        <span className="text-xs text-zinc-400 uppercase">
          {fr.scoring.points}
        </span>
        {score.breakdown.length === 0 ? (
          <p className="text-sm text-zinc-500">{fr.scoring.noPoints}</p>
        ) : (
          <ul className="flex flex-col gap-0.5 text-sm">
            {score.breakdown.map((line) => (
              <li key={line.key} className="flex justify-between gap-2">
                <span className="text-zinc-300">
                  {fr.scoring.line(fr.scoreLines[line.key], line.count)}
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
          <span className="tabular-nums">{formatPoints(score.points)}</span>
        </p>
      </div>
    </article>
  );
}
