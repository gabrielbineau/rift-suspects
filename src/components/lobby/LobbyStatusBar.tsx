import type { LobbyStatus } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

/** "Équipe A : 4/5 ✔ · Équipe B : 2 joueurs, il en faut au moins 3 ✖" */
export function LobbyStatusBar({ status }: { status: LobbyStatus }) {
  const items = [
    ...status.teams.map((t) => ({
      key: `team-${t.team}`,
      ok: t.valid,
      text: fr.lobby.teamStatus(t.team, t.count, t.min, t.max),
    })),
    ...(status.strayPlayers > 0
      ? [
          {
            key: "stray",
            ok: false,
            text: fr.lobby.strayPlayers(status.strayPlayers),
          },
        ]
      : []),
    ...(status.roles.valid
      ? []
      : [
          {
            key: "roles",
            ok: false,
            text: fr.lobby.rolesStatus(
              status.roles.needed,
              status.roles.available,
            ),
          },
        ]),
  ];

  return (
    <p
      data-testid="lobby-status"
      aria-live="polite"
      className="flex flex-wrap gap-x-2 gap-y-1 rounded-xl bg-white/5 px-4 py-3 text-sm"
    >
      {items.map((item, i) => (
        <span key={item.key} className="flex gap-2">
          {i > 0 && (
            <span aria-hidden className="text-ink-500">
              ·
            </span>
          )}
          <span className={item.ok ? "text-emerald-300" : "text-rose-300"}>
            {item.text}
          </span>
        </span>
      ))}
    </p>
  );
}
