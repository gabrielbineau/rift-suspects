import { expect, test } from "@playwright/test";

test("the rules page is linked from the footer and shows REGLES.md", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Règles du jeu" }).click();
  await expect(page).toHaveURL(/\/regles$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Règles du jeu/ }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "7. Points" })).toBeVisible();
  // Developer notes stay out of the page.
  await expect(page.getByText("src/lib/game")).toHaveCount(0);

  await page
    .getByRole("navigation", { name: "Sommaire" })
    .getByRole("link", { name: "6. Vote" })
    .click();
  await expect(page).toHaveURL(/#6-vote$/);
});
