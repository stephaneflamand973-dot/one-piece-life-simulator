import { expect, test, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const home = "Port-Écume";
const gateway = "Loguetown";
const cape = "Cap des Jumeaux";
const whiskyPeak = "Whisky Peak";

async function setSail(page: Page, career: "Cartographe" | "Pirate") {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("AUBE-271");
  await page.getByRole("button", { name: "Personnage", exact: true }).click();
  await page.getByLabel("Carrière", { exact: true }).fill(career);
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function chart(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

function reverseMountain(page: Page) {
  return chart(page).getByRole("region", {
    name: "Reverse Mountain",
    exact: true,
  });
}

function islandCard(page: Page, island: string) {
  return chart(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: island, exact: true }),
    });
}

function coastalDeparture(page: Page, island: string) {
  return islandCard(page, island).getByRole("button", {
    name: `Naviguer vers ${island}`,
    exact: true,
  });
}

async function acceptEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
}

async function sailCoast(page: Page, island: string) {
  await openVoyage(page, "Carte");
  await coastalDeparture(page, island).click();
  await expect(islandCard(page, island)).toContainText("Escale actuelle");
  await acceptEncounter(page);
}

async function readStats(page: Page) {
  const stats = page.getByLabel("Statistiques du personnage", { exact: true });
  const values = await Promise.all(
    ["Santé", "Énergie", "Pièces"].map(async (name) => {
      const value = await stats
        .locator("dt")
        .filter({ hasText: new RegExp(`^${name}$`) })
        .locator("xpath=following-sibling::dd[1]")
        .locator("strong")
        .innerText();
      return Number(value.replace(/\s/g, ""));
    }),
  );
  return { health: values[0], energy: values[1], coins: values[2] };
}

async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const [, day, hour] = /Jour\s+(\d+)\s+(\d+)\s*h/.exec(clock) ?? [];
  if (!day || !hour) throw new Error(`Horloge du carnet illisible : ${clock}`);
  return (Number(day) - 1) * 24 + Number(hour);
}

test("ouvre la route de Grand Line, règle le Log Pose et rejoint Whisky Peak", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await setSail(page, "Cartographe");
  await openVoyage(page, "Carte");

  const passage = reverseMountain(page);
  const chartRoute = passage.getByRole("button", {
    name: "Relever la route de Loguetown",
    exact: true,
  });
  await expect(islandCard(page, gateway)).toHaveCount(0);
  await expect(chartRoute).toBeDisabled();
  await sailCoast(page, "Relais du Souffle");
  await expect(chartRoute).toBeEnabled();
  const beforeChart = await readClock(page);
  await chartRoute.click();
  expect(await readClock(page)).toBe(beforeChart + 1);
  await expect(islandCard(page, gateway)).toHaveCount(1);
  await sailCoast(page, gateway);

  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Travailler", exact: true }).click();
  await acceptEncounter(page);
  await openVoyage(page, "Carte");
  const cross = passage.getByRole("button", {
    name: "Franchir Reverse Mountain",
    exact: true,
  });
  await expect(cross).toBeEnabled();
  const beforeCross = await readStats(page);
  const departureTime = await readClock(page);
  await cross.click();
  const prompt = passage.getByRole("group", {
    name: "Cap sur Grand Line",
    exact: true,
  });
  const cancel = prompt.getByRole("button", { name: "Annuler", exact: true });
  await expect(cancel).toBeFocused();
  await expect(passage).toContainText(/aller simple/i);
  await expect(prompt).toContainText(
    /escales d’East Blue seront inaccessibles/,
  );
  await cancel.click();
  await expect(prompt).toHaveCount(0);
  expect(await readStats(page)).toEqual(beforeCross);
  expect(await readClock(page)).toBe(departureTime);
  await expect(islandCard(page, gateway)).toContainText("Escale actuelle");

  await cross.click();
  const confirm = prompt.getByRole("button", {
    name: "Confirmer le passage",
    exact: true,
  });
  if (isMobile) {
    expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await confirm.tap();
  } else {
    await confirm.press("Enter");
  }
  await expect(islandCard(page, cape)).toContainText("Escale actuelle");
  await expect(islandCard(page, gateway)).toHaveCount(0);
  await expect(islandCard(page, home)).toHaveCount(0);
  expect(await readClock(page)).toBe(departureTime + 8);
  expect(await readStats(page)).toEqual({
    health: beforeCross.health - 6,
    energy: beforeCross.energy - 28,
    coins: beforeCross.coins - 15,
  });
  const logPose = passage.getByRole("heading", {
    name: "Log Pose",
    exact: true,
  });
  if (!(await page.locator(".voyage-encounter").isVisible()))
    await expect(logPose).toBeFocused();
  await expect(passage).toContainText(/Encore 6 h de jeu avant Whisky Peak/);
  const whiskyDeparture = coastalDeparture(page, whiskyPeak);
  await expect(whiskyDeparture).toBeDisabled();
  const contracts = page.getByRole("region", {
    name: "Contrats du port",
    exact: true,
  });
  const offers = contracts.getByRole("button", {
    name: /^Accepter le contrat pour /,
  });
  await openVoyage(page, "Port", "Contrats");
  await expect(offers).toHaveCount(0);
  const prices = page.getByRole("table", { name: "Cours des autres ports" });
  await openVoyage(page, "Port", "Marché");
  await expect(prices).toHaveCount(0);

  await openVoyage(page, "Carte");
  await page.reload();
  await expect(islandCard(page, cape)).toContainText("Escale actuelle");
  await expect(passage).toContainText(/Encore 6 h de jeu avant Whisky Peak/);
  await expect(whiskyDeparture).toBeDisabled();
  await acceptEncounter(page);

  const restLink = passage.getByRole("link", {
    name: "Se reposer pendant le réglage",
    exact: true,
  });
  if (isMobile) await restLink.tap();
  else await restLink.press("Enter");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  await expect(rest).toBeFocused();
  await expect(rest).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
    const [restBounds, dockBounds] = await Promise.all([
      rest.boundingBox(),
      dock.boundingBox(),
    ]);
    if (!restBounds || !dockBounds)
      throw new Error("Commande de repos ou navigation hors écran.");
    expect(restBounds.height).toBeGreaterThanOrEqual(44);
    expect(restBounds.y).toBeGreaterThanOrEqual(0);
    expect(restBounds.y + restBounds.height).toBeLessThanOrEqual(dockBounds.y);
  }

  const beforeRest = await readClock(page);
  if (isMobile) await rest.tap();
  else await rest.press("Enter");
  expect(await readClock(page)).toBe(beforeRest + 6);
  await page.reload();
  await expect(rest).toBeFocused();
  expect(await readClock(page)).toBe(beforeRest + 6);
  const returnToLogPose = page.getByRole("link", {
    name: "Retour au Log Pose",
    exact: true,
  });
  if (isMobile) await returnToLogPose.tap();
  else await returnToLogPose.press("Enter");
  await expect(logPose).toBeFocused();
  await expect(logPose).toBeInViewport({ ratio: 1 });
  await expect(passage).toContainText(/Log Pose réglé sur Whisky Peak/);
  await expect(whiskyDeparture).toBeEnabled();
  await openVoyage(page, "Port", "Contrats");
  await expect(offers).toHaveCount(1);
  await expect(offers.first()).toHaveAccessibleName(
    `Accepter le contrat pour ${whiskyPeak}`,
  );
  const portsWithQuotes = prices.getByRole("rowheader");
  await openVoyage(page, "Port", "Marché");
  await expect(portsWithQuotes).toHaveText([whiskyPeak]);
  await sailCoast(page, whiskyPeak);
  await expect(
    passage.getByRole("link", {
      name: "Voir le retour balisé au Cap des Jumeaux",
      exact: true,
    }),
  ).toBeVisible();
  await sailCoast(page, cape);
  await openVoyage(page, "Journal");
  const journal = page.getByRole("list", { name: "Historique des événements" });
  await expect(
    journal.getByText("Passage de Reverse Mountain", { exact: true }),
  ).toBeVisible();
});

test("le fret actif bloque le passage à Reverse Mountain", async ({ page }) => {
  await setSail(page, "Pirate");
  await sailCoast(page, gateway);
  const cross = reverseMountain(page).getByRole("button", {
    name: "Franchir Reverse Mountain",
    exact: true,
  });
  await expect(cross).toBeEnabled();
  const contracts = page.getByRole("region", {
    name: "Contrats du port",
    exact: true,
  });
  await openVoyage(page, "Port", "Contrats");
  await contracts
    .getByRole("button", { name: /^Accepter le contrat pour / })
    .first()
    .click();
  await openVoyage(page, "Carte");
  await expect(cross).toBeDisabled();
  await expect(cross).toHaveAccessibleDescription(/fret|contrat/i);
  await openVoyage(page, "Port", "Contrats");
  await contracts
    .getByRole("button", { name: "Abandonner le contrat", exact: true })
    .click();
  await contracts
    .getByRole("button", { name: "Confirmer l’abandon", exact: true })
    .click();
  await openVoyage(page, "Carte");
  await expect(cross).toBeEnabled();
});
