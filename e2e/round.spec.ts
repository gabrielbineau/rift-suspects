/**
 * Round end-to-end test (roadmap phase 4): LOBBY → REVEAL → PLAYING → STATS
 * with several synchronised clients. Needs the local Supabase stack.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";

async function openPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

async function createRoom(page: Page, nickname: string): Promise<string> {
  await page.goto("/");
  await page.getByLabel("Pseudo").fill(nickname);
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

/** Presses and holds the secret card, checks the role, then releases. */
async function holdRoleCard(page: Page) {
  const card = page.getByTestId("hold-to-reveal");
  await card.hover();
  await page.mouse.down();
  await expect(page.getByTestId("role-details")).toBeVisible();
  await page.mouse.up();
  await expect(page.getByTestId("role-details")).toHaveCount(0);
}

test("a round goes from LOBBY to STATS with synchronised clients", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const pages = await Promise.all(
    Array.from({ length: 3 }, () => openPage(browser)),
  );
  const [host, ...guests] = pages;
  if (!host) throw new Error("no host");

  const code = await createRoom(host, "Meneur");
  for (const [i, guest] of guests.entries()) {
    await joinByLink(guest, code, `Ami${i + 1}`);
  }
  await expect(host.getByTestId("player")).toHaveCount(3);

  // LOBBY → REVEAL
  await host.getByRole("button", { name: "Lancer la manche" }).click();
  for (const page of pages) {
    await expect(page.getByTestId("reveal-progress")).toHaveText(
      "0/3 joueurs ont vu leur rôle",
    );
    // The role is not in the page until the card is held.
    await expect(page.getByTestId("role-details")).toHaveCount(0);
    // "J'ai vu" needs a look at the card first.
    await expect(page.getByRole("button", { name: "J'ai vu" })).toBeDisabled();
  }

  // Each player looks at their role and confirms; everybody sees the count.
  for (const [i, page] of pages.entries()) {
    await holdRoleCard(page);
    await page.getByRole("button", { name: "J'ai vu" }).click();
    if (i < pages.length - 1) {
      for (const other of pages) {
        await expect(other.getByTestId("reveal-progress")).toHaveText(
          `${i + 1}/3 joueurs ont vu leur rôle`,
        );
      }
    }
  }

  // Everybody has seen their role: PLAYING starts by itself.
  for (const page of pages) {
    await expect(page.getByText("Temps de jeu")).toBeVisible();
    await expect(page.getByTestId("game-clock")).toHaveCount(0);
  }
  await expect(
    guests[0]!.getByRole("button", { name: "Top départ" }),
  ).toHaveCount(0);

  // "Top départ": the shared clock starts for everybody.
  await host.getByRole("button", { name: "Top départ" }).click();
  for (const page of pages) {
    await expect(page.getByTestId("game-clock")).toHaveText(/^0:0\d$/);
  }
  await expect(host.getByRole("button", { name: "Top départ" })).toHaveCount(0);

  // The role card can be held again during the game.
  await holdRoleCard(guests[1]!);

  // "Partie terminée" → STATS for everybody.
  host.once("dialog", (dialog) => void dialog.accept());
  await host.getByRole("button", { name: "Partie terminée" }).click();
  for (const page of pages) {
    await expect(
      page.getByRole("heading", { name: "Saisie des stats" }),
    ).toBeVisible();
  }

  await Promise.all(pages.map((p) => p.context().close()));
});
