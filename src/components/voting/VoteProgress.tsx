import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

/** Who has finished voting, never what they voted. */
export function VoteProgress({
  players,
  votedIds,
}: {
  players: PlayerRow[];
  votedIds: ReadonlySet<string>;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p
        className="text-center text-zinc-300"
        data-testid="vote-progress"
        aria-live="polite"
      >
        {fr.voting.progress(votedIds.size, players.length)}
      </p>
      <ul className="flex flex-wrap justify-center gap-2">
        {players.map((p) => {
          const done = votedIds.has(p.id);
          return (
            <li
              key={p.id}
              className={`rounded-full px-3 py-1 text-sm ${done ? "bg-emerald-500/15 text-emerald-200" : "bg-white/5 text-zinc-400"}`}
            >
              {p.nickname} · {done ? fr.voting.done : fr.voting.pending}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
