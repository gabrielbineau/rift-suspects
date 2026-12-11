/**
 * Bipolaire end-to-end test (REGLES.md §3, §4): his mood is shown on his card,
 * then an alert comes after the planned gap and his mood flips.
 * Needs the local Supabase stack.
 */
import { expect, test, type Page } from "@playwright/test";
import { closeAll, holdRoleCard, setUpRoom } from "./helpers";

/** Holds the card and reads the Bipolaire's current mood line. */
async function readMood(page: Page): Promise<string> {
  const card = page.getByTestId("hold-to-reveal");
  await card.hover();
  await page.mouse.down();
  const status = page.getByTestId("bipolar-status");
  await expect(status).toBeVisible();
  const text = (await status.textContent()) ?? "";
  await page.mouse.up();
  return text;
}

test("the Bipolaire gets an alert and switches mood", async ({ browser }) => {
  test.setTimeout(180_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");

  // Draft with only Impostor, Super-héros and Bipolaire: a Bipolaire is
  // dealt. A 1-minute gap keeps the test short.
  const main = host.getByRole("main");
  const roles = main.getByRole("group", { name: "Rôles actifs en Draft" });
  for (const role of ["Serpentin", "Droïde", "Double-face", "Roméo", "Escroc"])
    await roles.getByRole("checkbox", { name: role, exact: true }).uncheck();
  await roles
    .getByRole("checkbox", { name: "Bipolaire maison", exact: true })
    .check();
  await host
    .getByLabel("Bipolaire : écart minimum entre deux changements (min)")
    .fill("1");
  await host
    .getByLabel("Bipolaire : écart maximum entre deux changements (min)")
    .fill("1");
  await host.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(host.getByText("Réglages enregistrés.")).toBeVisible();
  await host.getByRole("button", { name: "Lancer la manche" }).click();

  const seen: string[] = [];
  for (const page of pages) {
    seen.push(await holdRoleCard(page));
    await page.getByRole("button", { name: "J'ai vu" }).click();
  }
  expect([...seen].sort()).toEqual(["Bipolaire", "Imposteur", "Super-héros"]);
  const bipolar = pages[seen.indexOf("Bipolaire")]!;

  await expect(host.getByText("Temps de jeu")).toBeVisible();
  await host.getByRole("button", { name: "Top départ" }).click();
  await expect(host.getByTestId("game-clock")).toBeVisible();

  const before = await readMood(bipolar);
  expect(before).toMatch(/Sois (extrêmement toxique|super good vibes)/);
  expect(before).toContain("Pas encore de changement");

  // One minute later: a neutral alert, and the other mood.
  await expect(bipolar.getByText(/Nouvelle info secrète/)).toBeVisible({
    timeout: 90_000,
  });
  const after = await readMood(bipolar);
  expect(after).toContain("1 changement depuis le top départ");
  expect(after).toMatch(
    before.includes("toxique") ? /super good vibes/ : /extrêmement toxique/,
  );
  // The other players get no alert.
  for (const page of pages.filter((p) => p !== bipolar))
    await expect(page.getByText(/Nouvelle info secrète/)).toHaveCount(0);

  await closeAll(pages);
});
