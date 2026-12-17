import { expect, test, type Page } from "@playwright/test";
import { recover } from "./grand-line-journey";
import { openVoyage } from "./voyage-navigation";

const cape = "Cap des Jumeaux";
const whiskyPeak = "Whisky Peak";
const littleGarden = "Little Garden";
const drum = "Île de Drum";

function chart(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

function islandCard(page: Page, destination: string) {
  return chart(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: destination, exact: true }),
    });
}

function coastalDeparture(page: Page, destination: string) {
  return islandCard(page, destination).getByRole("button", {
    name: `Naviguer vers ${destination}`,
    exact: true,
  });
}

async function settleEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible()) {
    await encounter.getByRole("button").last().click();
  }
}

async function sailCoast(page: Page, destination: string) {
  await openVoyage(page, "Carte");
  await coastalDeparture(page, destination).click();
  await expect(islandCard(page, destination)).toContainText("Escale actuelle");
  await settleEncounter(page);
}

async function reachWhiskyPeak(page: Page) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("AUBE-271");
  await page.getByRole("button", { name: "Personnage", exact: true }).click();
  await page.getByLabel("Carrière", { exact: true }).fill("Cartographe");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await sailCoast(page, "Relais du Souffle");
  await chart(page)
    .getByRole("button", { name: "Relever la route de Loguetown", exact: true })
    .click();
  await sailCoast(page, "Loguetown");
  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Travailler", exact: true }).click();
  await settleEncounter(page);
  await openVoyage(page, "Carte");
  await chart(page)
    .getByRole("button", { name: "Franchir Reverse Mountain", exact: true })
    .click();
  await chart(page)
    .getByRole("button", { name: "Confirmer le passage", exact: true })
    .click();
  await expect(islandCard(page, cape)).toContainText("Escale actuelle");
  await settleEncounter(page);
  await recover(page);
  await sailCoast(page, whiskyPeak);
}

async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const [, day, hour] = /Jour\s+(\d+)\s+(\d+)\s*h/.exec(clock) ?? [];
  if (!day || !hour) throw new Error(`Horloge du carnet illisible : ${clock}`);
  return (Number(day) - 1) * 24 + Number(hour);
}

async function readStat(page: Page, name: string) {
  const stats = page.getByLabel("Statistiques du personnage", { exact: true });
  const value = await stats
    .locator("dt")
    .filter({ hasText: new RegExp(`^${name}$`) })
    .locator("xpath=following-sibling::dd[1]")
    .locator("strong")
    .innerText();
  return Number(value.replace(/\s/g, ""));
}

test("ouvre les liaisons du Paradis, livre à Little Garden puis rejoint Drum avec l’Eternal Pose", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await reachWhiskyPeak(page);

  const routes = chart(page).getByRole("region", {
    name: "Routes du Paradis",
    exact: true,
  });
  const contracts = page.getByRole("region", {
    name: "Contrats du port",
    exact: true,
  });
  const offers = contracts.getByRole("button", {
    name: /^Accepter le contrat pour /,
  });
  const littleGardenOffer = contracts.getByRole("button", {
    name: `Accepter le contrat pour ${littleGarden}`,
    exact: true,
  });
  const chartRoute = routes.getByRole("button", {
    name: "Relever le cap vers Little Garden",
    exact: true,
  });

  await expect(islandCard(page, littleGarden)).toHaveCount(0);
  await expect(islandCard(page, drum)).toHaveCount(0);
  const beforeChart = await readClock(page);
  if (isMobile) {
    expect((await chartRoute.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await chartRoute.tap();
  } else {
    await chartRoute.press("Enter");
  }
  expect(await readClock(page)).toBe(beforeChart + 1);
  await expect(routes).toContainText(/Encore 8 h de jeu avant Little Garden/);
  await expect(coastalDeparture(page, littleGarden)).toBeDisabled();
  await openVoyage(page, "Port", "Contrats");
  await expect(littleGardenOffer).toHaveCount(0);

  await openVoyage(page, "Carte");
  await page.reload();
  await expect(islandCard(page, whiskyPeak)).toContainText("Escale actuelle");
  await expect(routes).toContainText(/Encore 8 h de jeu avant Little Garden/);
  await expect(coastalDeparture(page, littleGarden)).toBeDisabled();
  await recover(page);
  await openVoyage(page, "Carte");
  await expect(routes).toContainText(/Encore 2 h de jeu avant Little Garden/);
  await expect(coastalDeparture(page, littleGarden)).toBeDisabled();
  await recover(page);
  await openVoyage(page, "Carte");
  await expect(routes).toContainText("Log Pose réglé sur Little Garden.");
  await expect(coastalDeparture(page, littleGarden)).toBeEnabled();
  await openVoyage(page, "Port", "Contrats");
  await expect(offers).toHaveCount(2);
  await expect(
    contracts.getByRole("button", {
      name: `Accepter le contrat pour ${cape}`,
      exact: true,
    }),
  ).toBeVisible();
  await littleGardenOffer.click();
  await sailCoast(page, littleGarden);
  await openVoyage(page, "Port", "Contrats");
  await contracts
    .getByRole("button", { name: "Livrer la cargaison", exact: true })
    .click();
  await expect(contracts).toContainText(/Livraisons terminées\s*1/);
  await openVoyage(page, "Carte");
  await expect(coastalDeparture(page, cape)).toBeDisabled();

  const mission = routes.getByRole("button", {
    name: "Aider les navigateurs",
    exact: true,
  });
  const beforeMission = await readClock(page);
  const energyBefore = await readStat(page, "Énergie");
  const skillBefore = await readStat(page, "Compétence");
  const reputationBefore = await readStat(page, "Réputation");
  if (isMobile) await mission.tap();
  else await mission.press("Enter");
  expect(await readClock(page)).toBe(beforeMission + 4);
  expect(await readStat(page, "Énergie")).toBe(energyBefore - 20);
  expect(await readStat(page, "Compétence")).toBe(skillBefore + 2);
  expect(await readStat(page, "Réputation")).toBe(reputationBefore + 3);

  await page.reload();
  await expect(routes).toContainText(/Eternal Pose obtenu/);
  await expect(mission).toHaveCount(0);
  expect(await readStat(page, "Compétence")).toBe(skillBefore + 2);
  await expect(coastalDeparture(page, drum)).toBeEnabled();
  await sailCoast(page, drum);
  await openVoyage(page, "Port", "Contrats");
  await expect(offers).toHaveCount(1);
  await expect(offers.first()).toHaveAccessibleName(
    `Accepter le contrat pour ${littleGarden}`,
  );
  await openVoyage(page, "Carte");
  await expect(coastalDeparture(page, littleGarden)).toBeEnabled();
  await expect(coastalDeparture(page, whiskyPeak)).toBeDisabled();
  await expect(coastalDeparture(page, cape)).toBeDisabled();

  await openVoyage(page, "Escale");
  const explore = page.getByRole("button", { name: "Explorer", exact: true });
  if (await explore.isDisabled()) await recover(page);
  if (isMobile) await explore.tap();
  else await explore.press("Enter");

  const action = page.locator(".voyage-action-card").filter({ has: explore });
  const encounter = action.getByRole("region", {
    name: /^(Les piquets sous la neige|Le poêle du refuge|Le courrier du versant)$/,
  });
  const encounterHeading = encounter.getByRole("heading");
  await expect(encounter).toBeFocused();
  const scene = await encounterHeading.innerText();
  await page.reload();
  await expect(encounter).toBeFocused();
  await expect(encounterHeading).toHaveText(scene);

  const choices = encounter.getByRole("button");
  if (isMobile) {
    const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
    await expect(
      dock.getByRole("group", { name: "Ressources et heure", exact: true }),
    ).toBeVisible();
    await expect
      .poll(async () => {
        const [last, navigation] = await Promise.all([
          choices.last().boundingBox(),
          dock.boundingBox(),
        ]);
        if (!last || !navigation) return null;
        return Math.min(last.y, navigation.y - last.y - last.height);
      })
      .toBeGreaterThanOrEqual(0);
  }

  const choice = choices.first();
  if (isMobile) await choice.tap();
  else await choice.press("Enter");
  await expect(encounter).toHaveCount(0);
  const result = action.locator(".voyage-turn-result");
  await expect(result).toBeFocused();
  await expect(result.getByText(scene, { exact: true })).toBeVisible();
  const outcome = await result.locator("p").innerText();
  expect(outcome).toContain("Bilan");

  await openVoyage(page, "Journal");
  const latest = page
    .getByRole("list", { name: "Historique des événements" })
    .getByRole("listitem")
    .first();
  await expect(latest.getByText(scene, { exact: true })).toBeVisible();
  await expect(latest.getByText(outcome, { exact: true })).toBeVisible();
});
