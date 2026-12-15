import { expect, test, type Page } from "@playwright/test";
import {
  chart,
  contracts,
  islandCard,
  jaya,
  jayaRoutes,
  nanohana,
  offer,
  reachJaya,
  recover,
  readClock,
  readStat,
  settleEncounter,
  takeFreight,
} from "./grand-line-journey";
import { openVoyage } from "./voyage-navigation";

const skypiea = "Skypiea";

async function readVoyageState(page: Page) {
  const [clock, health, energy, coins, morale, skill, reputation] =
    await Promise.all([
      readClock(page),
      readStat(page, "Santé"),
      readStat(page, "Énergie"),
      readStat(page, "Pièces"),
      readStat(page, "Moral"),
      readStat(page, "Compétence"),
      readStat(page, "Réputation"),
    ]);
  return { clock, health, energy, coins, morale, skill, reputation };
}

test("attend le courant, rejoint Skypiea et revient après le relevé", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(100_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await reachJaya(page, isMobile);

  const map = chart(page);
  const shortcut = map.getByRole("link", {
    name: "Routes célestes",
    exact: true,
  });
  const routes = map.getByRole("region", {
    name: "Routes célestes",
    exact: true,
  });
  const skyCard = islandCard(page, skypiea);
  const encounter = page.locator(".voyage-encounter");
  const prepare = routes.getByRole("button", {
    name: "Préparer la traversée céleste",
    exact: true,
  });
  const wait = routes.getByRole("button", {
    name: "Attendre le prochain courant",
    exact: true,
  });
  const ascend = routes.getByRole("button", {
    name: "Franchir le Knock-Up Stream",
    exact: true,
  });
  const survey = routes.getByRole("button", {
    name: "Relever la mer de nuages",
    exact: true,
  });
  const descend = routes.getByRole("button", {
    name: "Redescendre vers Jaya",
    exact: true,
  });
  const gifts = page.getByRole("region", {
    name: "Dons de l’Aube",
    exact: true,
  });

  await expect(skyCard).toHaveCount(0);
  await expect(shortcut).toHaveCount(0);
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await openVoyage(page, "Escale");
  await work.click();
  await settleEncounter(page);
  await work.click();
  await settleEncounter(page);
  await openVoyage(page, "Carte");
  const investigation = jayaRoutes(page);
  await investigation
    .getByRole("button", { name: "Observer les courants", exact: true })
    .click();
  await expect(shortcut).toHaveCount(0);
  await investigation
    .getByRole("button", { name: "Croiser les témoignages", exact: true })
    .click();
  await expect(
    investigation.getByRole("heading", {
      name: "Dossier complet",
      exact: true,
    }),
  ).toBeVisible();
  await recover(page);
  await openVoyage(page, "Équipage", "Dons");
  await gifts
    .getByRole("button", { name: "Choisir Souffle des alizés", exact: true })
    .click();

  await openVoyage(page, "Carte");
  if (isMobile) await shortcut.tap();
  else await shortcut.press("Enter");
  await expect(
    routes.getByRole("heading", { name: "Routes célestes", exact: true }),
  ).toBeFocused();
  if (isMobile)
    expect((await prepare.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const beforePreparation = await readVoyageState(page);
  await prepare.click();
  expect(await readVoyageState(page)).toEqual({
    ...beforePreparation,
    clock: beforePreparation.clock + 2,
    energy: beforePreparation.energy - 8,
    coins: beforePreparation.coins - 4,
  });
  await page.reload();
  await expect(islandCard(page, jaya)).toContainText("Escale actuelle");
  await expect(prepare).toHaveCount(0);
  await expect(skyCard).toHaveCount(0);

  // Repos de six heures. Un repos supplémentaire ferme une fenêtre déjà ouverte.
  await recover(page);
  await openVoyage(page, "Carte");
  if (!(await wait.isVisible())) {
    await recover(page);
    await openVoyage(page, "Carte");
  }
  await expect(wait).toBeEnabled();
  await expect(ascend).toBeDisabled();
  const beforeWait = await readVoyageState(page);
  const hour = beforeWait.clock % 24;
  expect(hour < 6 || (hour >= 12 && hour < 18)).toBe(true);
  const nextWindow = hour < 6 ? 6 : 18;
  await wait.click();
  expect(await readVoyageState(page)).toEqual({
    ...beforeWait,
    clock: beforeWait.clock + nextWindow - hour,
  });
  await expect(ascend).toBeEnabled();
  await page.reload();
  expect((await readClock(page)) % 24).toBe(nextWindow);

  const portContracts = contracts(page);
  await takeFreight(page, nanohana);
  await openVoyage(page, "Carte");
  await expect(ascend).toBeDisabled();
  await expect(ascend).toHaveAccessibleDescription(/fret|contrat/i);
  await openVoyage(page, "Port", "Contrats");
  await portContracts
    .getByRole("button", { name: "Abandonner le contrat", exact: true })
    .click();
  await portContracts
    .getByRole("button", { name: "Confirmer l’abandon", exact: true })
    .click();
  await openVoyage(page, "Carte");
  await expect(ascend).toBeEnabled();

  const beforeAscent = await readVoyageState(page);
  if (isMobile) {
    expect((await ascend.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await ascend.tap();
  } else {
    await ascend.press("Enter");
  }
  expect(await readVoyageState(page)).toEqual({
    ...beforeAscent,
    clock: beforeAscent.clock + 4,
    energy: beforeAscent.energy - 20,
    coins: beforeAscent.coins - 8,
    health: beforeAscent.health - 4,
    morale: Math.min(100, beforeAscent.morale + 6),
    reputation: Math.min(100, beforeAscent.reputation + 3),
  });
  await expect(skyCard).toContainText("Escale actuelle");
  await expect(
    routes.getByRole("heading", { name: "Île des Anges", exact: true }),
  ).toBeFocused();
  await expect(encounter).toHaveCount(0);
  await openVoyage(page, "Équipage", "Dons");
  await expect(gifts).toContainText("Don disponible aujourd’hui");
  await openVoyage(page, "Port", "Contrats");
  await expect(offer(page, jaya)).toHaveCount(0);
  await openVoyage(page, "Carte");
  await expect(
    map.getByRole("button", {
      name: "Naviguer vers Jaya",
      exact: true,
      disabled: false,
    }),
  ).toHaveCount(0);
  if (isMobile) {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }

  const beforeSurvey = await readVoyageState(page);
  await survey.click();
  expect(await readVoyageState(page)).toEqual({
    ...beforeSurvey,
    clock: beforeSurvey.clock + 3,
    energy: beforeSurvey.energy - 10,
    skill: Math.min(100, beforeSurvey.skill + 3),
    reputation: Math.min(100, beforeSurvey.reputation + 2),
  });
  const surveyReport = routes.getByRole("heading", {
    name: "Relevé de la mer de nuages",
    exact: true,
  });
  await expect(surveyReport).toBeFocused();
  await page.reload();
  await expect(skyCard).toContainText("Escale actuelle");
  await expect(surveyReport).toBeVisible();
  await expect(survey).toHaveCount(0);

  const beforeDescent = await readVoyageState(page);
  await descend.click();
  expect(await readVoyageState(page)).toEqual({
    ...beforeDescent,
    clock: beforeDescent.clock + 4,
    energy: beforeDescent.energy - 16,
  });
  await expect(islandCard(page, jaya)).toContainText("Escale actuelle");
  await expect(skyCard).toContainText("Déjà visitée");
  await expect(encounter).toHaveCount(0);
  await openVoyage(page, "Équipage", "Dons");
  await expect(gifts).toContainText("Don disponible aujourd’hui");
  await openVoyage(page, "Port", "Contrats");
  await expect(offer(page, skypiea)).toHaveCount(0);
  await openVoyage(page, "Carte");
  await expect(
    map.getByRole("button", {
      name: "Naviguer vers Skypiea",
      exact: true,
      disabled: false,
    }),
  ).toHaveCount(0);

  await openVoyage(page, "Port", "Marché");
  const market = page.getByRole("region", {
    name: "Marché du port",
    exact: true,
  });
  await market
    .getByRole("combobox", { name: "Marchandise", exact: true })
    .selectOption({ label: "Sel fumé" });
  await market.getByRole("spinbutton", { name: "Quantité" }).fill("8");
  await market.getByRole("button", { name: "Acheter", exact: true }).click();
  await recover(page);

  const beforeWork = await readVoyageState(page);
  expect(beforeWork.clock % 24).toBe(14);
  expect(beforeWork.coins).toBe(3);
  await page
    .getByRole("link", { name: "Routes célestes", exact: true })
    .click();
  await expect(wait).toBeEnabled();
  await expect(ascend).toBeDisabled();
  const warning = routes.getByText("Il manque 5 pièces pour partir.", {
    exact: true,
  });
  const workLink = routes.getByRole("link", {
    name: "Travailler au quai",
    exact: true,
  });
  await expect(warning).toBeInViewport({ ratio: 1 });
  await expect(workLink).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
    const [bounds, dockBounds] = await Promise.all([
      workLink.boundingBox(),
      dock.boundingBox(),
    ]);
    expect(bounds).not.toBeNull();
    expect(dockBounds).not.toBeNull();
    if (bounds && dockBounds) {
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(dockBounds.y);
    }
    await workLink.tap();
  } else {
    await workLink.press("Enter");
  }
  await expect(work).toBeFocused();
  await work.click();
  await settleEncounter(page);
  const afterWork = await readVoyageState(page);
  expect(afterWork.clock).toBe(beforeWork.clock + 4);
  expect(afterWork.clock % 24).toBe(18);
  expect(afterWork.coins).toBeGreaterThanOrEqual(8);

  await page.reload();
  await expect(work).toBeFocused();
  await page
    .getByRole("link", { name: "Retour aux routes célestes", exact: true })
    .click();
  await expect(
    routes.getByRole("heading", { name: "Routes célestes" }),
  ).toBeFocused();
  await expect(ascend).toBeInViewport();
  await expect(ascend).toBeEnabled();
  await expect(warning).toHaveCount(0);
  await ascend.click();
  await expect(skyCard).toContainText("Escale actuelle");
  expect(await readClock(page)).toBe(afterWork.clock + 4);
});
