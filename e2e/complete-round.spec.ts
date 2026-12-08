/**
 * Complete round end-to-end tests (roadmap phase 8): a 1-team room (3
 * browser contexts) and a 2-team room (6 contexts) each play one full round,
 * LOBBY → REVEAL → PLAYING → STATS → DEBATE → VOTING → SCORING.
 * The role revealed at SCORING must be the one each player saw on their card.
 * Needs the local Supabase stack.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  closeAll,
  everyone,
  finishRound,
  nicknameAt,
  playGame,
  setUpRoom,
} from "./helpers";

/** Every page shows, for every player, the role they saw at REVEAL. */
async function expectRevealedRoles(pages: Page[], roles: string[]) {
  await everyone(pages, async (page) => {
    for (const [i, role] of roles.entries()) {
      const reveal = page.getByTestId("player-reveal").filter({
        has: page.getByRole("heading", { name: nicknameAt(i), exact: true }),
      });
      await expect(reveal.getByTestId("revealed-role")).toHaveText(role);
    }
  });
}

const cases = [
  { size: 3, label: "1 équipe", format: "single" },
  { size: 6, label: "2 équipes", format: "duo" },
] as const;

for (const { size, label, format } of cases) {
  test(`a ${label} room of ${size} players plays a complete round`, async ({
    browser,
  }) => {
    test.setTimeout(size * 45_000);
    const { host, pages } = await setUpRoom(browser, size, label);
    await host.getByRole("button", { name: "Lancer la manche" }).click();
    await everyone(pages, (page) =>
      expect(page.getByTestId("reveal-progress")).toHaveText(
        `0/${size} joueurs ont vu leur rôle`,
      ),
    );

    const roles = await playGame(host, pages);
    expect(roles.every((role) => role.length > 0)).toBe(true);
    // Every team has at least one Impostor (REGLES.md §3).
    expect(roles.filter((role) => role === "Imposteur").length).toBeGreaterThan(
      format === "duo" ? 1 : 0,
    );

    await finishRound(host, pages, format);
    await expectRevealedRoles(pages, roles);
    await expect(host.getByText("Manche 1/3")).toBeVisible();

    await closeAll(pages);
  });
}
