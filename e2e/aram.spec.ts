/**
 * ARAM end-to-end test (roadmap phase 13): a round played in ARAM mode deals
 * the ARAM roles and sends the Droid an order of the ARAM bank only.
 * Needs the local Supabase stack.
 */
import { expect, test } from "@playwright/test";
import { ordersOfMode } from "../src/lib/game/content/orders";
import {
  closeAll,
  everyone,
  finishRound,
  holdRoleCard,
  setUpRoom,
} from "./helpers";

test("an ARAM round sends the Droid an ARAM order", async ({ browser }) => {
  test.setTimeout(180_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");

  // ARAM with only Impostor, Super-héros and Droïde: a Droid is dealt.
  const main = host.getByRole("main");
  await main.getByText("ARAM", { exact: true }).click();
  const aramRoles = main.getByRole("group", { name: "Rôles actifs en ARAM" });
  for (const role of ["Serpentin", "Double-face", "Roméo", "Escroc"])
    await aramRoles
      .getByRole("checkbox", { name: role, exact: true })
      .uncheck();
  await host.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(host.getByText("Réglages enregistrés.")).toBeVisible();
  // The guests see the mode in the settings summary.
  await everyone(pages.slice(1), (page) =>
    expect(page.getByText(/^ARAM · 1 équipe/)).toBeVisible(),
  );
  await host.getByRole("button", { name: "Lancer la manche" }).click();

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

  // The first order comes at the top départ, from the ARAM bank.
  const aramTexts = ordersOfMode("aram").map((order) => order.text);
  const draftOnly = ordersOfMode("draft")
    .map((order) => order.text)
    .filter((text) => !aramTexts.includes(text));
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
  expect(draftOnly.some((text) => orderText.startsWith(text))).toBe(false);

  await host.getByRole("button", { name: "Partie terminée" }).click();
  await everyone(pages, (page) =>
    expect(
      page.getByRole("heading", { name: "Saisie des stats" }),
    ).toBeVisible(),
  );
  await finishRound(host, pages, "single");

  await closeAll(pages);
});
