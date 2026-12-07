import { formatClock } from "@/lib/format";
import type { DroidOrderRow } from "@/lib/hooks/useDroidOrders";
import { fr } from "@/lib/i18n/fr";

/** Orders already received by the Droid, newest first. */
export function DroidOrderList({
  orders,
  gameStartedAt,
}: {
  orders: DroidOrderRow[];
  gameStartedAt: string | null;
}) {
  const start = gameStartedAt ? new Date(gameStartedAt).getTime() : null;
  const newestFirst = [...orders].reverse();
  return (
    <div className="mt-2 w-full text-left" data-testid="droid-orders">
      <span className="text-sm font-semibold text-zinc-300">
        {fr.playing.droidTitle}
      </span>
      {newestFirst.length === 0 ? (
        <p className="text-sm text-zinc-400">{fr.playing.droidNone}</p>
      ) : (
        <ol className="mt-1 flex flex-col gap-2">
          {newestFirst.map((order, i) => (
            <li
              key={order.id}
              className={`rounded-lg px-3 py-2 text-sm ${
                i === 0
                  ? "bg-violet-500/20 text-violet-50"
                  : "bg-white/5 text-zinc-400"
              }`}
            >
              {order.text}
              {start !== null && (
                <span className="block text-xs text-zinc-500">
                  {fr.playing.droidSentAt(
                    formatClock(
                      (new Date(order.sent_at).getTime() - start) / 1000,
                    ),
                  )}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
