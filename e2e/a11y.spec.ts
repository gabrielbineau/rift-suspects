import { expect, test } from "@playwright/test";

test("the first Tab shows a skip link that jumps to the content", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Aller au contenu" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenu$/);
});

test("the room announces its phase to screen readers", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Pseudo").fill("Clavier");
  await page.getByRole("button", { name: "Créer" }).click();
  await expect(page.getByTestId("phase-announcer")).toHaveText(
    "Nouvelle phase : Lobby",
  );
  await expect(page.getByTestId("phase-announcer")).toHaveAttribute(
    "aria-live",
    "polite",
  );
});
