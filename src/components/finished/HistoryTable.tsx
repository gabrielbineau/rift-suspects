import { getRole } from "@/lib/game";
import { formatPoints } from "@/lib/format";
import type { HistoryRound } from "@/lib/hooks/useGameHistory";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

/** Each player's role and points, round by round. */
export function HistoryTable({
  players,
  rounds,
  totals,
}: {
  players: PlayerRow[];
  rounds: HistoryRound[];
  totals: ReadonlyMap<string, number>;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{fr.finished.history}</h3>
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full text-sm" data-testid="history-table">
          <thead className="bg-white/5 text-left text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-3 py-2">{fr.finished.player}</th>
              {rounds.map((r) => (
                <th key={r.number} className="px-3 py-2">
                  {fr.finished.roundShort(r.number)}
                </th>
              ))}
              <th className="px-3 py-2 text-right">{fr.finished.total}</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr key={player.id} className="border-t border-white/5">
                <td className="px-3 py-2 font-medium">{player.nickname}</td>
                {rounds.map((r) => {
                  const score = r.scores.find((s) => s.playerId === player.id);
                  return (
                    <td key={r.number} className="px-3 py-2 whitespace-nowrap">
                      {score ? (
                        <>
                          <span className="text-zinc-300">
                            {getRole(score.role).name}
                          </span>{" "}
                          <span className="text-zinc-400 tabular-nums">
                            ({formatPoints(score.points)})
                          </span>
                        </>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {totals.get(player.id) ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
