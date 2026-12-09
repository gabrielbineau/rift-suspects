/**
 * Shared helpers for the end-to-end tests that play rounds with several
 * players. Each player is a separate browser context (a private window).
 * They need the local Supabase stack (`npx supabase start`).
 */
import { expect, type Browser, type Page } from "@playwright/test";

export type FormatLabel = "1 équipe" | "2 équipes";

export async function openPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Every confirmation (validate with missing stats, lock vote…) is accepted.
  page.on("dialog", (dialog) => void dialog.accept());
  return page;
}

export async function createRoom(
  page: Page,
  nickname: string,
  format: FormatLabel,
): Promise<string> {
  await page.goto("/");
  await page.getByLabel("Pseudo").fill(nickname);
  await page.getByText(format, { exact: true }).first().click();
  const create = page.getByRole("button", { name: "Créer" });
  await expect(create).toBeEnabled();
  await create.click();
  await page.waitForURL(/\/room\/[A-Z0-9]{5}$/);
  const code = page.url().split("/").pop();
  if (!code) throw new Error("no room code in URL");
  return code;
}

export async function joinByLink(page: Page, code: string, nickname: string) {
  await page.goto(`/room/${code}`);
  await page.getByLabel("Pseudo").fill(nickname);
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByTestId("lobby-status")).toBeVisible();
}

export const HOST_NICKNAME = "Meneur";

/** Nickname of the player at `index` in the pages returned by `setUpRoom`. */
export function nicknameAt(index: number): string {
  return index === 0 ? HOST_NICKNAME : `Ami${index}`;
}

/**
 * Opens `size` browsers; the first creates the room, the others join it.
 * In the 2-team format, each newcomer joins the team that needs players the
 * most, so both teams end up the same size.
 */
export async function setUpRoom(
  browser: Browser,
  size: number,
  format: FormatLabel,
): Promise<{ host: Page; pages: Page[] }> {
  const pages = await Promise.all(
    Array.from({ length: size }, () => openPage(browser)),
  );
  const host = pages[0]!;
  const code = await createRoom(host, HOST_NICKNAME, format);
  for (const [i, guest] of pages.slice(1).entries()) {
    await joinByLink(guest, code, nicknameAt(i + 1));
  }
  await expect(host.getByTestId("player")).toHaveCount(size);
  return { host, pages };
}

/** Holds the secret card, reads the role name, then releases. */
export async function holdRoleCard(page: Page): Promise<string> {
  const card = page.getByTestId("hold-to-reveal");
  await card.hover();
  await page.mouse.down();
  const details = page.getByTestId("role-details");
  await expect(details).toBeVisible();
  const role = (await details.locator("span").first().textContent()) ?? "";
  await page.mouse.up();
  return role.trim();
}

export async function everyone(
  pages: Page[],
  check: (page: Page) => Promise<void>,
) {
  await Promise.all(pages.map(check));
}

/** REVEAL → PLAYING → STATS. Returns the role each player saw on their card. */
export async function playGame(host: Page, pages: Page[]): Promise<string[]> {
  const roles: string[] = [];
  for (const page of pages) {
    roles.push(await holdRoleCard(page));
    await page.getByRole("button", { name: "J'ai vu" }).click();
  }
  await expect(host.getByText("Temps de jeu")).toBeVisible();
  await host.getByRole("button", { name: "Top départ" }).click();
  await expect(host.getByTestId("game-clock")).toBeVisible();
  await host.getByRole("button", { name: "Partie terminée" }).click();
  await everyone(pages, (page) =>
    expect(
      page.getByRole("heading", { name: "Saisie des stats" }),
    ).toBeVisible(),
  );
  return roles;
}

export async function enterMyStats(page: Page, kills: number) {
  const main = page.getByRole("main");
  await main.getByLabel("Kills", { exact: true }).fill(String(kills));
  await main.getByLabel("Morts", { exact: true }).fill("2");
  await main.getByLabel("Assists", { exact: true }).fill("5");
  await main
    .getByLabel("Dégâts aux champions", { exact: true })
    .fill(String(10000 + kills));
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Stats enregistrées ✔")).toBeVisible();
}

/** STATS → VOTING → SCORING. The last player enters no stats. */
export async function finishRound(
  host: Page,
  pages: Page[],
  format: "single" | "duo",
) {
  const entering = pages.slice(0, -1);
  for (const [i, page] of entering.entries()) await enterMyStats(page, i);
  await expect(host.getByTestId("stats-progress")).toHaveText(
    `${entering.length}/${pages.length} joueurs ont saisi leurs stats`,
  );

  // The duration is prefilled from the clock; the host picks the outcome.
  const resultForm = host.getByTestId("team-result-A");
  await expect(resultForm.getByLabel("min", { exact: true })).toHaveValue("0");
  await resultForm.getByRole("button", { name: "Victoire" }).click();
  await resultForm
    .getByRole("button", { name: "Enregistrer le résultat" })
    .click();
  await expect(host.getByTestId("team-result-line-A")).toContainText(
    "Victoire",
  );
  if (format === "duo") {
    // "Même partie" gives team B the opposite outcome.
    await expect(host.getByTestId("team-result-line-B")).toContainText(
      "Défaite",
    );
  }

  await host
    .getByRole("button", { name: "Valider et passer au vote" })
    .click();
  // No debate phase: the debate happens during the vote.
  await everyone(pages, async (page) => {
    await expect(page.getByRole("heading", { name: "Vote" })).toBeVisible();
    await expect(page.getByTestId("phase-timer")).toHaveText(/^\d+:\d\d$/);
  });

  const teamSize = format === "duo" ? pages.length / 2 : pages.length;
  // Each voter sees the stats of their own team only; missing stats are 0.
  await everyone(pages, (page) =>
    expect(
      page.getByTestId("stats-table").getByTestId("stats-row"),
    ).toHaveCount(teamSize),
  );
  await expect(host.getByTestId("stats-table")).not.toContainText("non saisi");
  for (const [i, page] of pages.entries()) {
    const rows = page.getByTestId("ballot-row");
    await expect(rows).toHaveCount(teamSize - 1);
    const submit = page.getByRole("button", { name: "Valider mon vote" });
    await expect(submit).toBeDisabled();
    for (const row of await rows.all())
      await row.getByRole("combobox").selectOption({ label: "Imposteur" });
    await submit.click();
    // The last ballot moves the round straight on to SCORING.
    if (i < pages.length - 1) {
      await expect(page.getByText(/Vote verrouillé/)).toBeVisible();
      await expect(host.getByTestId("vote-progress")).toHaveText(
        `${i + 1}/${pages.length} joueurs ont voté`,
      );
    }
  }

  // Everybody has voted: SCORING starts by itself.
  await everyone(pages, async (page) => {
    await expect(
      page.getByRole("heading", { name: "Résultats de la manche" }),
    ).toBeVisible();
    await expect(page.getByTestId("player-reveal")).toHaveCount(1);
    await page.getByRole("button", { name: "Tout révéler" }).click();
    await expect(page.getByTestId("player-reveal")).toHaveCount(pages.length);
    await expect(page.getByTestId("ranking").getByRole("listitem")).toHaveCount(
      pages.length,
    );
  });
}

export async function closeAll(pages: Page[]) {
  await Promise.all(pages.map((p) => p.context().close()));
}
