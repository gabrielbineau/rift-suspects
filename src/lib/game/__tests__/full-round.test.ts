import { describe, expect, it } from "vitest";
import { assignRoles } from "../assign";
import { scoreRound } from "../scoring";
import { parseSettings } from "../settings";
import { initialRoundState, nextPhase } from "../state-machine";
import { balanceTeams, validateTeams } from "../teams";
import type { Player, PlayerStats, RoleGuess, TeamResult } from "../types";
import { validateBallot } from "../votes";
import { seededRng } from "./helpers";

/**
 * Simulates a complete round in 2-team format, from the lobby to the score
 * (phase 1 "done when" criterion of ROADMAP.md).
 */
describe("full round, 2 teams", () => {
  it("runs from role assignment to the score", () => {
    const rng = seededRng(2026);
    const settings = parseSettings({
      format: "duo",
      activeRoles: [
        "impostor",
        "superhero",
        "serpentine",
        "droid",
        "twoFace",
        "romeo",
        "swindler",
        "oracle",
        "chatterbox",
      ],
      impostorsPerTeam: 2,
    });

    // LOBBY: 8 players all joined team A, the host balances the teams.
    const joined: Player[] = Array.from({ length: 8 }, (_, i) => ({
      id: `p${i + 1}`,
      nickname: `Joueur ${i + 1}`,
      team: "A",
    }));
    expect(validateTeams(joined, "duo")).not.toEqual([]);
    const players = balanceTeams(joined, "duo");
    expect(validateTeams(players, "duo")).toEqual([]);

    let state = nextPhase(initialRoundState(settings.rounds), "START_GAME");
    expect(state).toMatchObject({ phase: "REVEAL", round: 1 });

    // REVEAL: roles are assigned per team.
    const roles = assignRoles(players, settings, rng);
    expect(roles).toHaveLength(8);
    state = nextPhase(state, "END_REVEAL");
    state = nextPhase(state, "END_GAME");
    expect(state.phase).toBe("STATS");

    // STATS: same game, A wins and B loses. Strangers do not exist for the engine.
    const results: TeamResult[] = [
      { team: "A", outcome: "win", durationSeconds: 28 * 60 + 40 },
      { team: "B", outcome: "loss", durationSeconds: 28 * 60 + 40 },
    ];
    const stats: PlayerStats[] = players.map((p, i) => ({
      playerId: p.id,
      kills: i,
      deaths: 8 - i,
      assists: (i * 3) % 7,
      damage: 10000 + i * 1500,
    }));
    state = nextPhase(nextPhase(state, "VALIDATE_STATS"), "END_DEBATE");
    expect(state.phase).toBe("VOTING");

    // VOTING: everyone guesses "Impostor" for every teammate, except p1 who does not vote.
    const guesses: RoleGuess[] = players
      .filter((p) => p.id !== "p1")
      .flatMap((voter) =>
        validateBallot({
          voterId: voter.id,
          ballot: players
            .filter((p) => p.team === voter.team && p.id !== voter.id)
            .map((p) => ({ targetId: p.id, guessedRole: "impostor" as const })),
          members: roles,
          activeRoles: settings.activeRoles,
        }),
      );
    state = nextPhase(state, "END_VOTING");
    expect(state.phase).toBe("SCORING");

    // SCORING
    const scores = scoreRound(roles, guesses, results, stats, settings);
    expect(scores.map((s) => s.playerId).sort()).toEqual(
      players.map((p) => p.id).sort(),
    );
    for (const score of scores) {
      expect(score.points).toBe(
        score.breakdown.reduce((sum, l) => sum + l.points, 0),
      );
      expect(score.role).toBe(
        roles.find((r) => r.playerId === score.playerId)?.role,
      );
    }

    // p1 did not vote: no vote line in its breakdown.
    const p1 = scores.find((s) => s.playerId === "p1");
    expect(
      p1?.breakdown.some(
        (l) => l.key === "correctGuess" || l.key === "wrongGuess",
      ),
    ).toBe(false);

    // Impostors of the winning team A lose 3 points for the win.
    for (const r of roles.filter(
      (r) => r.team === "A" && r.role === "impostor",
    )) {
      const score = scores.find((s) => s.playerId === r.playerId);
      expect(score?.breakdown).toContainEqual({
        key: "win",
        count: 1,
        pointsEach: -3,
        points: -3,
      });
    }

    // On to the next round.
    state = nextPhase(state, "NEXT_ROUND");
    expect(state).toMatchObject({ phase: "REVEAL", round: 2 });
  });
});
