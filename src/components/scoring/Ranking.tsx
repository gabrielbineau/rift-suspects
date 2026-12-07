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
    <section
      className="animate-reveal flex flex-col gap-2"
      data-testid="ranking"
    >
      <h3 className="text-lg font-semibold">{fr.scoring.ranking}</h3>
      <ol className="flex flex-col gap-1">
        {ranked.map(({ player, score, rank }) => {
          const round = scores.find((s) => s.playerId === player.id);
          return (
            <li
              key={player.id}
              className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2"
            >
              <span className="w-6 text-center font-bold text-violet-300">
                {rank}
              </span>
              <span className="flex-1">{player.nickname}</span>
              {round && (
                <span className="text-sm text-zinc-400 tabular-nums">
                  ({formatPoints(round.points)})
                </span>
              )}
              <span className="font-semibold tabular-nums">
                {fr.scoring.total(score)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
