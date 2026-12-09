"use client";

import { useState } from "react";
import { setWordSaid } from "@/app/actions/round-end";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { useAction } from "@/lib/hooks/useAction";
import { useChatterboxWords } from "@/lib/hooks/useChatterboxWords";
import { fr } from "@/lib/i18n/fr";

/**
 * STATS, Bavard only: ticks the words he placed during the game (REGLES.md
 * §7). Folded by default so a neighbour does not read it over his shoulder.
 */
export function WordChecklist({
  roomCode,
  roundId,
  gameStartedAt,
}: {
  roomCode: string;
  roundId: string;
  gameStartedAt: string | null;
}) {
  const { words, loaded, reload } = useChatterboxWords(
    roundId,
    true,
    gameStartedAt,
  );
  const { run, error } = useAction();
  // Ticks show at once; the server's answer confirms (or undoes) them.
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const isSaid = (w: { id: string; said: boolean }) => ticked[w.id] ?? w.said;
  const said = words.filter(isSaid).length;

  async function toggle(wordId: string, value: boolean) {
    setTicked((t) => ({ ...t, [wordId]: value }));
    const result = await run(() =>
      setWordSaid(roomCode, { wordId, said: value }),
    );
    if (!result.ok)
      setTicked((t) =>
        Object.fromEntries(Object.entries(t).filter(([id]) => id !== wordId)),
      );
    reload();
  }

  return (
    <details
      className="rounded-2xl border border-white/10 bg-ink-900/70 p-4"
      data-testid="word-checklist"
    >
      <summary className="cursor-pointer font-semibold">
        {fr.stats.secretInfo}
      </summary>
      <div className="mt-3 flex flex-col gap-3">
        <p className="text-sm text-ink-400">{fr.stats.wordsHint}</p>
        {loaded && (
          <ul className="flex flex-col gap-2">
            {words.map((w) => (
              <li key={w.id}>
                <label className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                  <input
                    type="checkbox"
                    className="size-5 accent-rift-500"
                    checked={isSaid(w)}
                    onChange={(e) => void toggle(w.id, e.target.checked)}
                  />
                  <span>« {w.word} »</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-ink-300" role="status">
          {fr.stats.wordsCount(said, words.length)}
        </p>
        <ErrorMessage code={error} />
      </div>
    </details>
  );
}
