import { formatClock } from "@/lib/format";
import type { ChatterboxWordRow } from "@/lib/hooks/useChatterboxWords";
import { fr } from "@/lib/i18n/fr";

/** Words already received by the Bavard, newest first. */
export function ChatterboxWordList({
  words,
  gameStartedAt,
}: {
  words: ChatterboxWordRow[];
  gameStartedAt: string | null;
}) {
  const start = gameStartedAt ? new Date(gameStartedAt).getTime() : null;
  const newestFirst = [...words].reverse();
  const receivedAt = (sentAt: string) => {
    const at = new Date(sentAt).getTime();
    // The first word comes with the role, before the top départ.
    return start === null || at < start
      ? fr.playing.wordAtReveal
      : fr.playing.droidSentAt(formatClock((at - start) / 1000));
  };
  return (
    <div className="mt-2 w-full text-left" data-testid="chatterbox-words">
      <span className="text-sm font-semibold text-ink-300">
        {fr.playing.wordsTitle}
      </span>
      <ol className="mt-1 flex flex-col gap-2">
        {newestFirst.map((w, i) => (
          <li
            key={w.id}
            className={`rounded-lg px-3 py-2 text-sm ${
              i === 0
                ? "bg-rift-500/20 text-rift-50"
                : "bg-white/5 text-ink-400"
            }`}
          >
            « {w.word} »
            <span className="block text-xs text-ink-400">
              {receivedAt(w.sent_at)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
