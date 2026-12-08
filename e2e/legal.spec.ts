import { expect, test, type Page } from "@playwright/test";

const LEGAL =
  "Projet fan non affilié à Riot Games ni à Solary. League of Legends est une marque de Riot Games, Inc.";

async function expectLegalNotice(page: Page) {
  await expect(page.getByTestId("legal-notice")).toHaveText(LEGAL);
}

test("the legal notice is in the footer of every page", async ({ page }) => {
  await page.goto("/");
  await expectLegalNotice(page);

  await page.goto("/regles");
  await expectLegalNotice(page);

  await page.goto("/");
  await page.getByLabel("Pseudo").fill("Mentions");
  await page.getByRole("button", { name: "Créer" }).click();
  await expect(page.getByTestId("room-code")).toBeVisible();
  await expectLegalNotice(page);
});
