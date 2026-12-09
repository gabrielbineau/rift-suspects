/**
 * Bavard end-to-end test (roadmap phase 11): his words, the checklist in
 * STATS and the words bracket in the score. Needs the local Supabase stack.
 */
import { expect, test } from "@playwright/test";
import {
  closeAll,
  finishRound,
  nicknameAt,
  playGame,
  setUpRoom,
} from "./helpers";

test("the Bavard ticks his words and scores on the share placed", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const { host, pages } = await setUpRoom(browser, 3, "1 équipe");

  // Only Impostor, Super-héros and Bavard: 3 players, so a Bavard is dealt.
  const main = host.getByRole("main");
  for (const role of ["Serpentin", "Droïde", "Double-face", "Roméo", "Escroc"])
    await main.getByRole("checkbox", { name: role, exact: true }).uncheck();
  await main.getByRole("checkbox", { name: /^Bavard/ }).check();
  await host.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(host.getByText("Réglages enregistrés.")).toBeVisible();
  await host.getByRole("button", { name: "Lancer la manche" }).click();

  const roles = await playGame(host, pages);
  const bavardIndex = roles.indexOf("Bavard");
  expect(bavardIndex).toBeGreaterThanOrEqual(0);
  const bavard = pages[bavardIndex]!;

  // Only the Bavard gets the checklist, folded until he opens it.
  for (const [i, page] of pages.entries())
    await expect(page.getByTestId("word-checklist")).toHaveCount(
      i === bavardIndex ? 1 : 0,
    );
  const checklist = bavard.getByTestId("word-checklist");
  await checklist.getByText("Tes infos secrètes").click();
  // The game was short: only the first word, received with the role.
  await expect(checklist.getByRole("checkbox")).toHaveCount(1);
  await expect(checklist.getByRole("status")).toHaveText("0 / 1 mot placé");
  await checklist.getByRole("checkbox").check();
  await expect(checklist.getByRole("status")).toHaveText("1 / 1 mot placé");
  // The tick is saved on the server: it survives a reload.
  await expect(async () => {
    await bavard.reload();
    await checklist.getByText("Tes infos secrètes").click();
    await expect(checklist.getByRole("checkbox")).toBeChecked({
      timeout: 2000,
    });
  }).toPass();

  // Everybody votes "Imposteur": nobody spots the Bavard → 100 % placed, +2.
  await finishRound(host, pages, "single");
  const reveal = host.getByTestId("player-reveal").filter({
    has: host.getByRole("heading", {
      name: nicknameAt(bavardIndex),
      exact: true,
    }),
  });
  await expect(reveal).toContainText("Mots placés : plus de 75 %");
  await expect(reveal).toContainText("(1 / 1 mot placé)");

  await closeAll(pages);
});
