"use client";

import { Fragment, useState } from "react";
import { submitStats } from "@/app/actions/round-end";
import {
  teamLeaders,
  teamsInPlay,
  type RoomFormat,
  type StatKey,
  type TeamId,
  type TeamLeaders,
} from "@/lib/game";
import { formatClock } from "@/lib/format";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import type { RoundResults } from "@/lib/hooks/useRoundResults";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/Button";
import { StatsForm } from "./StatsForm";

interface StatsTableProps {
  roomCode: string;
  format: RoomFormat;
  players: PlayerRow[];
  results: RoundResults;
  /** The host can correct anyone's stats (STATS phase only). */
  canEdit: boolean;
  /** Only this team (the voter's team during VOTING). Default: every team. */
  team?: string;
  /** Highlights the first of the team in each stat (REGLES.md §5). */
  showLeaders?: boolean;
}

/** First of `team` for each stat, ties included, among the stats entered. */
function leadersOf(
  team: TeamId,
  players: PlayerRow[],
  results: RoundResults,
): TeamLeaders | null {
  const ids = new Set(players.filter((p) => p.team === team).map((p) => p.id));
  const stats = results.stats
    .filter((s) => ids.has(s.player_id))
    .map((s) => ({ ...s, playerId: s.player_id }));
  return stats.length > 0 ? teamLeaders(stats) : null;
}

/** Recap of every team's result and every player's stats. */
export function StatsTable({
  roomCode,
  format,
  players,
  results,
  canEdit,
  team: onlyTeam,
  showLeaders = false,
}: StatsTableProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const teams = teamsInPlay(format).filter(
    (t) => onlyTeam === undefined || t === onlyTeam,
  );

  return (
    <div className="flex flex-col gap-5" data-testid="stats-table">
      {showLeaders && (
        <p className="text-xs text-ink-400">{fr.stats.leadersLegend}</p>
      )}
      {teams.map((team) => {
        const leaders = showLeaders ? leadersOf(team, players, results) : null;
        const cell = (playerId: string, key: StatKey) =>
          leaders?.[key].includes(playerId) ? "font-bold text-amber-200" : "";
        const lead = (playerId: string, key: StatKey) =>
          leaders?.[key].includes(playerId) ? (
            <span className="sr-only"> {fr.stats.leader}</span>
          ) : null;
        return (
          <div key={team} className="flex flex-col gap-2">
            <TeamResultLine team={team} format={format} results={results} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead className="text-left text-ink-400">
                  <tr>
                    <th className="py-1 pr-2 font-normal">{fr.stats.player}</th>
                    <th className="px-1 text-center font-normal">K</th>
                    <th className="px-1 text-center font-normal">D</th>
                    <th className="px-1 text-center font-normal">A</th>
                    <th className="px-1 text-right font-normal">
                      {fr.stats.damage}
                    </th>
                    {canEdit && <th />}
                  </tr>
                </thead>
                <tbody>
                  {players
                    .filter((p) => p.team === team)
                    .map((p) => {
                      const s = results.stats.find((r) => r.player_id === p.id);
                      return (
                        <Fragment key={p.id}>
                          <tr
                            className="border-t border-white/5"
                            data-testid="stats-row"
                          >
                            <td className="py-1.5 pr-2">{p.nickname}</td>
                            {s ? (
                              <>
                                <td
                                  className={`px-1 text-center ${cell(p.id, "kills")}`}
                                >
                                  {s.kills}
                                  {lead(p.id, "kills")}
                                </td>
                                <td
                                  className={`px-1 text-center ${cell(p.id, "deaths")}`}
                                >
                                  {s.deaths}
                                  {lead(p.id, "deaths")}
                                </td>
                                <td
                                  className={`px-1 text-center ${cell(p.id, "assists")}`}
                                >
                                  {s.assists}
                                  {lead(p.id, "assists")}
                                </td>
                                <td
                                  className={`px-1 text-right ${cell(p.id, "damage")}`}
                                >
                                  {s.damage.toLocaleString("fr-FR")}
                                  {lead(p.id, "damage")}
                                </td>
                              </>
                            ) : (
                              <td
                                colSpan={4}
                                className="px-1 text-center text-ink-400 italic"
                              >
                                {fr.stats.notEntered}
                              </td>
                            )}
                            {canEdit && (
                              <td className="pl-2 text-right">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={fr.stats.editFor(p.nickname)}
                                  onClick={() =>
                                    setEditing(editing === p.id ? null : p.id)
                                  }
                                >
                                  {fr.stats.correct}
                                </Button>
                              </td>
                            )}
                          </tr>
                          {canEdit && editing === p.id && (
                            <tr>
                              <td colSpan={6} className="pb-3">
                                <p className="mb-2 text-sm text-ink-300">
                                  {fr.stats.editFor(p.nickname)}
                                </p>
                                <StatsForm
                                  idPrefix={`edit-${p.id}`}
                                  initial={s ?? null}
                                  onSubmit={(stats) =>
                                    submitStats(roomCode, {
                                      ...stats,
                                      playerId: p.id,
                                    })
                                  }
                                  onDone={() => setEditing(null)}
                                  onCancel={() => setEditing(null)}
                                />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TeamResultLine({
  team,
  format,
  results,
}: {
  team: TeamId;
  format: RoomFormat;
  results: RoundResults;
}) {
  const row = results.teams.find((t) => t.team === team);
  const outcome =
    row?.result === "win" || row?.result === "loss"
      ? fr.outcomes[row.result]
      : fr.stats.resultMissing;
  const duration =
    row?.duration_seconds != null
      ? formatClock(row.duration_seconds)
      : fr.stats.resultMissing;
  const label = format === "duo" ? fr.lobby.team(team) : fr.stats.result;
  return (
    <p className="font-medium" data-testid={`team-result-line-${team}`}>
      {fr.stats.teamResult(label, outcome, duration)}
    </p>
  );
}
