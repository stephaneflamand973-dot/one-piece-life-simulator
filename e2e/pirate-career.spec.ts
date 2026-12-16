import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const crewName = "L’Équipage du Levant";
const shipName = "La Canopée";

async function setSail(page: Page, career: "Pirate" | "Cartographe") {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("Pavillon-5");
  await page.getByRole("button", { name: "Personnage", exact: true }).click();
  await page.getByLabel("Carrière", { exact: true }).fill(career);
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function valueFor(scope: Locator, term: string) {
  return scope
    .locator("dt")
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator("xpath=following-sibling::dd[1]");
}

async function numberIn(locator: Locator) {
  const text = (await locator.innerText()).replace(/\s/g, "");
  const number = /^\d+/.exec(text)?.[0];
  if (!number) throw new Error(`Valeur illisible : ${text}`);
  return Number(number);
}

function characterStat(page: Page, label: string) {
  return valueFor(
    page.getByLabel("Statistiques du personnage", { exact: true }),
    label,
  ).locator("strong");
}

function practice(page: Page) {
  return valueFor(
    page.getByRole("region", {
      name: "Progression de carrière",
      exact: true,
    }),
    "Points de carrière",
  );
}

function chart(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

function loguetown(page: Page) {
  return chart(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: "Loguetown", exact: true }),
    });
}

async function expectAboveDock(control: Locator, dock: Locator) {
  await expect
    .poll(async () => {
      const [controlBounds, dockBounds] = await Promise.all([
        control.boundingBox(),
        dock.boundingBox(),
      ]);
      if (!controlBounds || !dockBounds) return null;
      return dockBounds.y - controlBounds.y - controlBounds.height;
    })
    .toBeGreaterThanOrEqual(0);
}

test("hisse le pavillon, tient son équipage et rejoint Loguetown sous le regard de la Marine", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await setSail(page, "Pirate");

  const panel = page.getByRole("region", {
    name: "Pavillon pirate",
    exact: true,
  });
  const title = panel.getByRole("heading", {
    name: "Pavillon pirate",
    exact: true,
  });
  const clock = page.locator(".voyage-clock");
  const coins = characterStat(page, "Pièces");
  const energy = characterStat(page, "Énergie");
  await openVoyage(page, "Équipage", "Pavillon");
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();

  const found = panel.getByRole("button", {
    name: "Hisser le pavillon",
    exact: true,
  });
  const crewField = panel.getByLabel("Nom de l’équipage", { exact: true });
  await crewField.fill("A");
  await panel.getByLabel("Nom du navire", { exact: true }).fill(shipName);
  const startingWallet = await numberIn(coins);
  await found.click();
  await expect(crewField).toHaveAttribute("aria-invalid", "true");
  expect(await numberIn(coins)).toBe(startingWallet);
  await expect(clock).toHaveText(/Jour 1\s*08 h/);
  await crewField.fill(crewName);
  if (isMobile) {
    expect((await found.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await found.tap();
  } else {
    await found.press("Enter");
  }
  await expect(panel).toContainText(crewName);
  await expect(panel).toContainText(shipName);
  expect(await numberIn(coins)).toBe(startingWallet - 10);
  await expect(clock).toHaveText(/Jour 1\s*10 h/);
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^0\b/);
  await openVoyage(page, "Équipage", "Pavillon");

  const stats = panel.getByLabel("Statistiques du pavillon", { exact: true });
  const bounty = valueFor(stats, "Prime de la Marine");
  const expeditions = valueFor(stats, "Expéditions menées");
  await expect(bounty).toHaveText(/0\s+berrys/i);
  await expect(expeditions).toHaveText("0");

  const recruit = panel.getByRole("button", { name: /^Recruter / });
  const recruitName = (await recruit.innerText())
    .trim()
    .match(/^Recruter\s+(.+)/)?.[1];
  if (!recruitName) throw new Error("Candidature sans nom visible.");
  await recruit.click();
  expect(await numberIn(coins)).toBe(startingWallet - 18);
  await expect(clock).toHaveText(/Jour 1\s*12 h/);
  const roster = panel.getByRole("list", {
    name: "Membres de l’équipage",
    exact: true,
  });
  await expect(roster.getByText(recruitName, { exact: true })).toBeVisible();
  await expect(
    panel.getByRole("button", {
      name: `Recruter ${recruitName}`,
      exact: true,
    }),
  ).toHaveCount(0);

  const rival = panel.getByRole("button", {
    name: "Défier un équipage rival",
    exact: true,
  });
  const treasure = panel.getByRole("button", {
    name: "Chercher un trésor",
    exact: true,
  });

  await openVoyage(page, "Journal");
  await expect(
    page
      .getByRole("list", { name: "Historique des événements" })
      .getByText("Recrue pirate à bord", { exact: true }),
  ).toBeVisible();
  await openVoyage(page, "Équipage", "Pavillon");
  const shortcut = panel.getByRole("link", {
    name: "Voir les expéditions",
    exact: true,
  });
  const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
  await expect(shortcut).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    expect((await shortcut.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await expectAboveDock(shortcut, dock);
    await shortcut.tap();
  } else {
    await shortcut.click();
  }
  const expeditionTitle = panel.getByRole("heading", {
    name: "Expéditions",
    exact: true,
  });
  await expect(expeditionTitle).toBeFocused();
  await expect(treasure).toBeEnabled();
  await expect(treasure).toBeInViewport({ ratio: 1 });
  if (isMobile) await expectAboveDock(treasure, dock);

  await page.reload();
  await expect(expeditionTitle).toBeFocused();
  await expect(treasure).toBeEnabled();
  await expect(treasure).toBeInViewport({ ratio: 1 });
  if (isMobile) await expectAboveDock(treasure, dock);

  const beforeRival = await numberIn(energy);
  const rivalWallet = await numberIn(coins);
  await rival.click();
  expect(await numberIn(energy)).toBe(beforeRival - 25);
  expect(await numberIn(coins)).toBe(rivalWallet + 4);
  await expect(clock).toHaveText(/Jour 1\s*15 h/);
  await expect(bounty).toHaveText(/^250\s*000\s+berrys$/i);
  await expect(expeditions).toHaveText("1");
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^1\b/);
  await openVoyage(page, "Équipage", "Pavillon");
  await expect(panel).toContainText(/Patrouille de la Marine.*15\s*%/);
  await expect(rival).toBeDisabled();
  await expect(treasure).toBeDisabled();

  await openVoyage(page, "Carte");
  const destination = loguetown(page);
  const sail = destination.getByRole("button", {
    name: "Naviguer vers Loguetown",
    exact: true,
  });
  await expect(sail).toBeEnabled();
  await sail.click();
  await expect(destination).toContainText("Escale actuelle");
  const patrol = page.getByRole("region", {
    name: "Patrouille de la Marine",
    exact: true,
  });
  await expect(patrol).toBeVisible();
  await openVoyage(page, "Équipage", "Pavillon");
  await expect(treasure).toBeDisabled();

  await page.reload();
  await expect(patrol).toBeVisible();
  await expect(panel).toContainText(crewName);
  await expect(panel).toContainText(shipName);
  await expect(roster.getByText(recruitName, { exact: true })).toBeVisible();
  await expect(bounty).toHaveText(/^250\s*000\s+berrys$/i);
  await openVoyage(page, "Carte");
  await expect(destination).toContainText("Escale actuelle");
  await patrol
    .getByRole("button", { name: "Accepter l’inspection", exact: true })
    .click();
  await expect(patrol).toHaveCount(0);

  await openVoyage(page, "Escale");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  for (
    let count = 0;
    count < 4 && (await clock.innerText()).includes("Jour 1");
    count += 1
  ) {
    await rest.click();
  }
  await expect(clock).toContainText("Jour 2");
  await openVoyage(page, "Équipage", "Carrière");
  const priorPractice = await numberIn(practice(page));
  await openVoyage(page, "Équipage", "Pavillon");
  await expect(treasure).toBeEnabled();
  const beforeTreasure = await numberIn(energy);
  const treasureWallet = await numberIn(coins);
  await treasure.click();
  expect(await numberIn(energy)).toBe(beforeTreasure - 21);
  expect(await numberIn(coins)).toBe(treasureWallet + 26);
  await openVoyage(page, "Équipage", "Carrière");
  expect(await numberIn(practice(page))).toBe(priorPractice + 1);
  await openVoyage(page, "Équipage", "Pavillon");
  await expect(bounty).toHaveText(/^350\s*000\s+berrys$/i);
  await expect(expeditions).toHaveText("2");
  await expect(rival).toBeDisabled();

  await page.reload();
  await expect(bounty).toHaveText(/^350\s*000\s+berrys$/i);
  await expect(expeditions).toHaveText("2");
  await expect(treasure).toBeDisabled();
  expect(await numberIn(coins)).toBe(treasureWallet + 26);
});

test("laisse la carte d’un Cartographe intacte et rend l’atlas accessible", async ({
  page,
}) => {
  await setSail(page, "Cartographe");
  await openVoyage(page, "Équipage", "Carrière");
  await expect(
    page.getByRole("link", { name: "Pavillon", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Pavillon pirate", exact: true }),
  ).toHaveCount(0);
  await openVoyage(page, "Carte");
  await expect(loguetown(page)).toHaveCount(0);
  await chart(page).getByRole("link", { name: "Atlas de One Piece" }).click();
  const atlas = page.getByRole("region", {
    name: "Atlas de One Piece",
    exact: true,
  });
  await expect(
    atlas.getByRole("heading", { name: "Atlas de One Piece", exact: true }),
  ).toBeVisible();
  await atlas
    .locator("summary")
    .filter({ hasText: "Mers et passages" })
    .click();
  const grandLine = valueFor(atlas, "Grand Line");
  await expect(grandLine).toBeVisible();
  await expect(grandLine).toContainText("Nouveau Monde");
  await atlas.locator("summary").filter({ hasText: "Escales" }).click();
  const loguetownEntry = valueFor(atlas, "Loguetown");
  await expect(loguetownEntry).toBeVisible();
  await expect(loguetownEntry).toContainText("nouvelles parties Pirate");
});
