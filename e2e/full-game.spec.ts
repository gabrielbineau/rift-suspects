/**
 * Full game end-to-end tests (roadmap phase 5): STATS → DEBATE → VOTING →
 * SCORING and the next round, with synchronised clients. Needs the local
 * Supabase stack.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";

async function openPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Every confirmation (validate with missing stats, skip debate, lock vote…) is accepted.
  page.on("dialog", (dialog) => void dialog.accept());
  return page;
}

async function createRoom(
  page: Page,
  nickname: string,
  format: "1 équipe" | "2 équipes",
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

async function joinByLink(page: Page, code: string, nickname: string) {
  await page.goto(`/room/${code}`);
  await page.getByLabel("Pseudo").fill(nickname);
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(page.getByTestId("lobby-status")).toBeVisible();
}

async function setUpRoom(
  browser: Browser,
  size: number,
  format: "1 équipe" | "2 équipes",
): Promise<{ host: Page; pages: Page[] }> {
  const pages = await Promise.all(
    Array.from({ length: size }, () => openPage(browser)),
  );
  const host = pages[0]!;
  const code = await createRoom(host, "Meneur", format);
  for (const [i, guest] of pages.slice(1).entries()) {
    await joinByLink(guest, code, `Ami${i + 1}`);
  }
  await expect(host.getByTestId("player")).toHaveCount(size);
  return { host, pages };
}

async function holdRoleCard(page: Page) {
  const card = page.getByTestId("hold-to-reveal");
  await card.hover();
  await page.mouse.down();
  await expect(page.getByTestId("role-details")).toBeVisible();
  await page.mouse.up();
}

async function everyone(pages: Page[], check: (page: Page) => Promise<void>) {
  await Promise.all(pages.map(check));
}

/** REVEAL → PLAYING → STATS. */
async function playGame(host: Page, pages: Page[]) {
  for (const page of pages) {
    await holdRoleCard(page);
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
}

async function enterMyStats(page: Page, kills: number) {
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

/** STATS → DEBATE → VOTING → SCORING. The last player enters no stats. */
async function finishRound(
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
    .getByRole("button", { name: "Valider et passer au débat" })
    .click();
  await everyone(pages, async (page) => {
    await expect(page.getByRole("heading", { name: "Débat" })).toBeVisible();
    await expect(page.getByTestId("phase-timer")).toHaveText(/^\d+:\d\d$/);
  });
  // Missing stats were counted as 0.
  await expect(host.getByTestId("stats-table")).not.toContainText("non saisi");

  await host.getByRole("button", { name: "Passer au vote" }).click();
  await everyone(pages, (page) =>
    expect(page.getByRole("heading", { name: "Vote" })).toBeVisible(),
  );

  const teamSize = format === "duo" ? pages.length / 2 : pages.length;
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

test("a 1-team round goes from STATS to SCORING, then to the next round", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");
  await host.getByRole("button", { name: "Lancer la manche" }).click();

  await playGame(host, pages);

  // A guest cannot enter the team result nor validate.
  await expect(pages[1]!.getByTestId("team-result-A")).toHaveCount(0);
  await expect(
    pages[1]!.getByRole("button", { name: "Valider et passer au débat" }),
  ).toHaveCount(0);

  await finishRound(host, pages, "single");
  await expect(host.getByText("Manche 1/3")).toBeVisible();

  // Guests wait; the host starts round 2.
  await expect(
    pages[1]!.getByRole("button", { name: "Manche suivante" }),
  ).toHaveCount(0);
  await host.getByRole("button", { name: "Manche suivante" }).click();
  await everyone(pages, (page) =>
    expect(page.getByTestId("reveal-progress")).toHaveText(
      "0/3 joueurs ont vu leur rôle",
    ),
  );

  await Promise.all(pages.map((p) => p.context().close()));
});

test("a 3-round session in the 2-team format is played end to end", async ({
  browser,
}) => {
  test.setTimeout(480_000);
  const { host, pages } = await setUpRoom(browser, 6, "2 équipes");
  await host.getByRole("button", { name: "Lancer la manche" }).click();

  for (let round = 1; round <= 3; round++) {
    await playGame(host, pages);
    await finishRound(host, pages, "duo");
    await expect(host.getByText(`Manche ${round}/3`)).toBeVisible();
    if (round < 3) {
      await host.getByRole("button", { name: "Manche suivante" }).click();
      await everyone(pages, (page) =>
        expect(page.getByTestId("reveal-progress")).toHaveText(
          "0/6 joueurs ont vu leur rôle",
        ),
      );
    }
  }

  // After the last round, only "Terminer la partie" is offered.
  await expect(
    host.getByRole("button", { name: "Manche suivante" }),
  ).toHaveCount(0);
  await host.getByRole("button", { name: "Terminer la partie" }).click();
  await everyone(pages, async (page) => {
    await expect(
      page.getByRole("heading", { name: "Partie terminée" }),
    ).toBeVisible();
    await expect(page.getByText("3 manches jouées")).toBeVisible();
    await expect(
      page.getByTestId("podium").getByRole("listitem").first(),
    ).toBeVisible();
    // Everybody voted « Imposteur » for everyone: someone was suspected.
    await expect(page.getByTestId("awards")).toContainText("Le plus soupçonné");
    const history = page.getByTestId("history-table");
    await expect(history.getByRole("row")).toHaveCount(7);
    await expect(
      history.getByRole("columnheader", { name: "M3" }),
    ).toBeVisible();
  });
  // Only the host can replay.
  await expect(
    pages[1]!.getByRole("button", { name: "Rejouer avec les mêmes joueurs" }),
  ).toHaveCount(0);

  // Replay: back to the lobby, same players, same teams.
  await host
    .getByRole("button", { name: "Rejouer avec les mêmes joueurs" })
    .click();
  await everyone(pages, async (page) => {
    await expect(page.getByTestId("lobby-status")).toBeVisible();
    await expect(page.getByTestId("player")).toHaveCount(6);
  });
  await expect(host.getByTestId("lobby-status")).toContainText("Équipe A : 3");
  await expect(host.getByTestId("lobby-status")).toContainText("Équipe B : 3");

  // A new game starts again at round 1.
  await host.getByRole("button", { name: "Lancer la manche" }).click();
  await everyone(pages, (page) =>
    expect(page.getByTestId("reveal-progress")).toHaveText(
      "0/6 joueurs ont vu leur rôle",
    ),
  );

  await Promise.all(pages.map((p) => p.context().close()));
});

test("the DEBATE and VOTING timers end by themselves; a missing ballot is neutral", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");
  const main = host.getByRole("main");
  await main.getByLabel("Durée du débat (secondes)").fill("30");
  await main.getByLabel("Durée du vote (secondes)").fill("30");
  await host.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(host.getByText("Réglages enregistrés.")).toBeVisible();
  await host.getByRole("button", { name: "Lancer la manche" }).click();

  await playGame(host, pages);
  // Nobody enters stats: they all count as 0.
  await host
    .getByTestId("team-result-A")
    .getByRole("button", { name: "Défaite" })
    .click();
  await host.getByRole("button", { name: "Enregistrer le résultat" }).click();
  await expect(host.getByTestId("team-result-line-A")).toContainText("Défaite");
  await host
    .getByRole("button", { name: "Valider et passer au débat" })
    .click();

  // Nobody skips the debate: its server-side timer ends it.
  await everyone(pages, (page) =>
    expect(page.getByRole("heading", { name: "Débat" })).toBeVisible(),
  );
  await everyone(pages, (page) =>
    expect(page.getByRole("heading", { name: "Vote" })).toBeVisible({
      timeout: 45_000,
    }),
  );

  // Two players vote, the third never does.
  for (const page of pages.slice(0, 2)) {
    for (const row of await page.getByTestId("ballot-row").all())
      await row.getByRole("combobox").selectOption({ label: "Imposteur" });
    await page.getByRole("button", { name: "Valider mon vote" }).click();
    await expect(page.getByText(/Vote verrouillé/)).toBeVisible();
  }
  await expect(host.getByTestId("vote-progress")).toHaveText(
    "2/3 joueurs ont voté",
  );

  // The voting timer ends the round; the missing ballot shows as "no vote".
  await everyone(pages, (page) =>
    expect(
      page.getByRole("heading", { name: "Résultats de la manche" }),
    ).toBeVisible({ timeout: 45_000 }),
  );
  await host.getByRole("button", { name: "Tout révéler" }).click();
  await expect(host.getByTestId("player-reveal")).toHaveCount(3);
  await expect(host.getByText("pas de vote")).toHaveCount(2);

  await Promise.all(pages.map((p) => p.context().close()));
});
