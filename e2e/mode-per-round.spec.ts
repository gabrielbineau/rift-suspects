/**
 * The game mode is picked again before each round (REGLES.md §2): round 1 in
 * Draft, round 2 in ARAM, and the Droid of round 2 gets ARAM orders only.
 * Also: the round cannot start while the host has unsaved settings.
 * Needs the local Supabase stack.
 */
import { expect, test, type Page } from "@playwright/test";
import { ordersOfMode } from "../src/lib/game/content/orders";
import {
  closeAll,
  everyone,
  finishRound,
  holdRoleCard,
  playGame,
  setUpRoom,
} from "./helpers";

/** Keeps only Impostor, Super-héros and Droïde in the list of a mode. */
async function keepDroidRoles(host: Page, mode: "Draft" | "ARAM") {
  const main = host.getByRole("main");
  await main
    .getByRole("group", { name: "Mode de jeu" })
    .getByText(mode, { exact: true })
    .click();
  const roles = main.getByRole("group", { name: `Rôles actifs en ${mode}` });
  for (const role of ["Serpentin", "Double-face", "Roméo", "Escroc"])
    await roles.getByRole("checkbox", { name: role, exact: true }).uncheck();
}

test("the host picks Draft or ARAM again before the next round", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");
  const start = host.getByRole("button", { name: "Lancer la manche" });

  // Unsaved settings block the start: they would not be used by the round.
  await expect(start).toBeEnabled();
  await keepDroidRoles(host, "ARAM");
  await keepDroidRoles(host, "Draft");
  await expect(start).toBeDisabled();
  await expect(
    host.getByText(/Réglages modifiés mais pas enregistrés/),
  ).toBeVisible();
  await host.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(host.getByText("Réglages enregistrés.")).toBeVisible();
  await expect(start).toBeEnabled();

  // Round 1 in Draft.
  await start.click();
  await playGame(host, pages);
  await finishRound(host, pages, "single");

  // The next round's mode: Draft is proposed, the host picks ARAM.
  const nextMode = host.getByRole("group", {
    name: "Mode de la manche suivante",
  });
  await expect(nextMode.getByRole("radio", { name: /^Draft/ })).toBeChecked();
  await nextMode.getByText("ARAM", { exact: true }).click();
  await host.getByRole("button", { name: "Manche suivante" }).click();

  // Round 2: the Droid's first order comes from the ARAM bank.
  const roles: string[] = [];
  for (const page of pages) {
    roles.push(await holdRoleCard(page));
    await page.getByRole("button", { name: "J'ai vu" }).click();
  }
  expect([...roles].sort()).toEqual(["Droïde", "Imposteur", "Super-héros"]);
  const droid = pages[roles.indexOf("Droïde")]!;
  await expect(host.getByText("Temps de jeu")).toBeVisible();
  await host.getByRole("button", { name: "Top départ" }).click();
  await expect(host.getByTestId("game-clock")).toBeVisible();

  const aramTexts = ordersOfMode("aram").map((order) => order.text);
  const card = droid.getByTestId("hold-to-reveal");
  let orderText = "";
  await expect(async () => {
    await card.hover();
    await droid.mouse.down();
    const first = droid.getByTestId("droid-orders").getByRole("listitem");
    await expect(first).toHaveCount(1, { timeout: 2000 });
    orderText = (await first.first().textContent()) ?? "";
    await droid.mouse.up();
  }).toPass();
  expect(aramTexts.some((text) => orderText.startsWith(text))).toBe(true);

  await host.getByRole("button", { name: "Partie terminée" }).click();
  await everyone(pages, (page) =>
    expect(
      page.getByRole("heading", { name: "Saisie des stats" }),
    ).toBeVisible(),
  );

  await closeAll(pages);
});
