import { expect, test } from "@playwright/test";
import { closeAll, playGame, setUpRoom } from "./helpers";

test("the rules open in an overlay and close back to the same screen", async ({
  page,
}) => {
  await page.goto("/");
  // Something typed on the home screen must survive opening the rules.
  const nickname = page.getByLabel("Pseudo").first();
  await nickname.fill("Lina");

  await page.getByRole("button", { name: "Règles du jeu" }).click();
  const dialog = page.getByRole("dialog", { name: "Règles du jeu" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { level: 1, name: /Règles du jeu/ }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "7. Points" }),
  ).toBeAttached();
  // Developer notes stay out of the rules.
  await expect(dialog.getByText("src/lib/game")).toHaveCount(0);

  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(nickname).toHaveValue("Lina");

  // The header button opens it too, and Escape closes it.
  await page.getByRole("button", { name: "Règles", exact: true }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the rules open in the middle of a round, without losing a typed stat", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");
  await host.getByRole("button", { name: "Lancer la manche" }).click();
  await playGame(host, pages);

  const kills = host.getByRole("main").getByLabel("Kills", { exact: true });
  await kills.fill("7");
  await host.getByRole("button", { name: "Règles", exact: true }).click();
  const dialog = host.getByRole("dialog", { name: "Règles du jeu" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    host.getByRole("heading", { name: "Saisie des stats" }),
  ).toBeVisible();
  await expect(kills).toHaveValue("7");

  await closeAll(pages);
});

test("the rules page still works from a direct link", async ({ page }) => {
  await page.goto("/regles");
  await expect(
    page.getByRole("heading", { level: 1, name: /Règles du jeu/ }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Sommaire" })
    .getByRole("link", { name: "6. Vote" })
    .click();
  await expect(page).toHaveURL(/#6-vote$/);
});
