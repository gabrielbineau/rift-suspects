/**
 * Lobby end-to-end tests (roadmap phase 3). Needs the local Supabase stack
 * (`npx supabase start`) and `.env.local` pointing to it.
 * Each player is a separate browser context, i.e. a private window.
 */
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

test.describe.configure({ mode: "serial" });

interface Tab {
  context: BrowserContext;
  page: Page;
}

async function openTab(browser: Browser): Promise<Tab> {
  const context = await browser.newContext();
  const page = await context.newPage();
  return { context, page };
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

const team = (page: Page, id: "A" | "B") => page.getByTestId(`team-${id}`);

test("6 private windows form two teams of 3 and see each other live", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const tabs = await Promise.all(
    Array.from({ length: 6 }, () => openTab(browser)),
  );
  const [host, ...guests] = tabs;
  if (!host) throw new Error("no host");

  const code = await createRoom(host.page, "Hôte", "2 équipes");
  // New players go to the smaller team: A, B, A, B, A, B.
  for (const [i, guest] of guests.entries()) {
    await joinByLink(guest.page, code, `Joueur${i + 1}`);
  }

  for (const { page } of tabs) {
    await expect(team(page, "A").getByTestId("player")).toHaveCount(3);
    await expect(team(page, "B").getByTestId("player")).toHaveCount(3);
    await expect(page.getByTestId("lobby-status")).toContainText(
      "Équipe A : 3/5 ✔",
    );
    await expect(page.getByTestId("lobby-status")).toContainText(
      "Équipe B : 3/5 ✔",
    );
    // Presence: everybody is online.
    await expect(page.getByLabel("En ligne")).toHaveCount(6);
  }
  await expect(
    host.page.getByRole("button", { name: "Lancer la manche" }),
  ).toBeEnabled();

  // A player switches team: everybody sees it, and team A becomes invalid.
  const mover = guests[0]; // Joueur1, in team B
  if (!mover) throw new Error("no mover");
  await team(mover.page, "A")
    .getByRole("button", { name: "Rejoindre" })
    .click();
  for (const { page } of tabs) {
    await expect(team(page, "A").getByTestId("player")).toHaveCount(4);
    await expect(page.getByTestId("lobby-status")).toContainText(
      "Équipe B : 2 joueurs, il en faut au moins 3 ✖",
    );
  }

  // The host balances the teams again.
  await host.page
    .getByRole("button", { name: "Équilibrer les équipes" })
    .click();
  for (const { page } of tabs) {
    await expect(team(page, "B").getByTestId("player")).toHaveCount(3);
  }

  // Reconnection: a reload keeps the player in the room and in their team.
  const reloader = guests[2]; // Joueur3, still in team B
  if (!reloader) throw new Error("no reloader");
  const myRow = (page: Page) =>
    team(page, "B")
      .getByTestId("player")
      .filter({ hasText: /Joueur3\s*\(toi\)/ });
  await expect(myRow(reloader.page)).toHaveCount(1);
  await reloader.page.reload();
  await expect(myRow(reloader.page)).toHaveCount(1);
  await expect(reloader.page.getByTestId("player")).toHaveCount(6);

  await Promise.all(tabs.map((t) => t.context.close()));
});

test("the host can kick, and leaving hands the host role over", async ({
  browser,
}) => {
  const [host, second, third] = await Promise.all(
    Array.from({ length: 3 }, () => openTab(browser)),
  );
  if (!host || !second || !third) throw new Error("tabs");

  const code = await createRoom(host.page, "Patron", "1 équipe");
  await joinByLink(second.page, code, "Second");
  await joinByLink(third.page, code, "Troisième");
  await expect(host.page.getByTestId("player")).toHaveCount(3);

  // Duplicate nicknames are refused (case-insensitive).
  const late = await openTab(browser);
  await late.page.goto(`/room/${code}`);
  await late.page.getByLabel("Pseudo").fill("second");
  await late.page.getByRole("button", { name: "Rejoindre" }).click();
  await expect(
    late.page.getByText("Ce pseudo est déjà pris dans le salon."),
  ).toBeVisible();
  await late.context.close();

  // Kick
  host.page.once("dialog", (dialog) => void dialog.accept());
  await host.page
    .getByTestId("player")
    .filter({ hasText: "Troisième" })
    .getByRole("button", { name: "Expulser" })
    .click();
  await expect(
    third.page.getByText("Tu as été expulsé du salon."),
  ).toBeVisible();
  await expect(second.page.getByTestId("player")).toHaveCount(2);

  // The host leaves: the earliest remaining player becomes host.
  host.page.once("dialog", (dialog) => void dialog.accept());
  await host.page.getByRole("button", { name: "Quitter le salon" }).click();
  await host.page.waitForURL((url) => url.pathname === "/");
  await expect(second.page.getByTestId("player")).toHaveCount(1);
  await expect(
    second.page.getByTestId("player").filter({ hasText: "Hôte" }),
  ).toContainText("Second");
  await expect(
    second.page.getByRole("heading", { name: "Réglages" }),
  ).toBeVisible();

  await Promise.all([host, second, third].map((t) => t.context.close()));
});

const main = (page: Page) => page.getByRole("main");

test("host settings are saved and shown live to the other players", async ({
  browser,
}) => {
  const [host, guest] = await Promise.all([openTab(browser), openTab(browser)]);
  if (!host || !guest) throw new Error("tabs");
  const code = await createRoom(host.page, "Réglo", "1 équipe");
  await joinByLink(guest.page, code, "Curieux");
  await expect(guest.page.getByText("3 manches")).toBeVisible();

  await host.page.getByLabel("Nombre de manches").fill("5");
  await host.page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(host.page.getByText("Réglages enregistrés.")).toBeVisible();
  await expect(guest.page.getByText("5 manches")).toBeVisible();

  // Role timings: the Droïde's minimum cannot exceed its maximum.
  await expect(
    guest.page.getByText(/Droïde : un ordre toutes les 4 à 7 min/),
  ).toBeVisible();
  await host.page
    .getByLabel("Droïde : écart minimum entre deux ordres (min)")
    .fill("9");
  await expect(
    host.page.getByText(
      "Pour le Droïde, le minimum ne peut pas dépasser le maximum.",
    ),
  ).toBeVisible();
  await expect(
    host.page.getByRole("button", { name: "Enregistrer" }),
  ).toBeDisabled();
  await host.page
    .getByLabel("Droïde : écart minimum entre deux ordres (min)")
    .fill("2");
  await host.page
    .getByLabel("Double-face : intervalle entre deux bascules (min)")
    .fill("5");
  await host.page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    guest.page.getByText(
      /Droïde : un ordre toutes les 2 à 7 min · Double-face : bascule toutes les 5 min/,
    ),
  ).toBeVisible();

  // Draft / ARAM: each mode keeps its own active roles.
  await expect(guest.page.getByText(/^Draft · 1 équipe/)).toBeVisible();
  await main(host.page).getByText("ARAM", { exact: true }).click();
  await expect(
    host.page.getByRole("group", { name: "Rôles actifs en ARAM" }),
  ).toBeVisible();
  await main(host.page)
    .getByRole("checkbox", { name: "Escroc", exact: true })
    .uncheck();
  await host.page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(guest.page.getByText(/^ARAM · 1 équipe/)).toBeVisible();
  await expect(guest.page.getByText(/Escroc/)).toHaveCount(0);
  await main(host.page).getByText("Draft", { exact: true }).click();
  await expect(
    main(host.page).getByRole("checkbox", { name: "Escroc", exact: true }),
  ).toBeChecked();
  await main(host.page).getByText("ARAM", { exact: true }).click();

  // Switching to 2 teams shows both columns to everybody.
  await host.page
    .getByRole("main")
    .getByText("2 équipes", { exact: true })
    .click();
  await host.page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(team(guest.page, "B")).toBeVisible();
  await expect(guest.page.getByTestId("lobby-status")).toContainText(
    "Équipe B : 0 joueur, il en faut au moins 3 ✖",
  );

  await Promise.all([host, guest].map((t) => t.context.close()));
});
