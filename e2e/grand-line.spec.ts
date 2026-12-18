import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const home = "Port-Écume";
const gateway = "Loguetown";
const cape = "Cap des Jumeaux";
const whiskyPeak = "Whisky Peak";

async function setSail(
  page: Page,
  career: "Cartographe" | "Pirate",
  seed = "AUBE-271",
) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill(seed);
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

test("reprend le Log Pose après la patrouille de Reverse Mountain", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await setSail(page, "Pirate", "Pavillon-5");

  const activate = (control: Locator) =>
    isMobile ? control.tap() : control.press("Enter");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const pavilion = page.getByRole("region", {
    name: "Pavillon pirate",
    exact: true,
  });
  await openVoyage(page, "Équipage", "Pavillon");
  await pavilion
    .getByRole("button", { name: "Hisser le pavillon", exact: true })
    .click();
  await pavilion.getByRole("button", { name: /^Recruter / }).click();

  // Les défis de quatre jours portent la prime à un million et la patrouille à 30 %.
  for (const rests of [0, 2, 3, 4]) {
    if (rests > 0) {
      await openVoyage(page, "Escale");
      for (let count = 0; count < rests; count++) await rest.click();
      await openVoyage(page, "Équipage", "Pavillon");
    }
    await pavilion
      .getByRole("button", { name: "Défier un équipage rival", exact: true })
      .click();
  }
  await expect(pavilion).toContainText(/Patrouille de la Marine.*30\s*%/);

  const patrol = page.getByRole("region", {
    name: "Patrouille de la Marine",
    exact: true,
  });
  const resume = page.getByRole("link", {
    name: "Reprendre le Log Pose",
    exact: true,
  });
  await openVoyage(page, "Carte");
  await coastalDeparture(page, gateway).click();
  await expect(islandCard(page, gateway)).toContainText("Escale actuelle");
  await expect(patrol).toBeVisible();
  await patrol
    .getByRole("button", { name: "Accepter l’inspection", exact: true })
    .click();
  await expect(patrol).toHaveCount(0);
  await expect(resume).toHaveCount(0);

  await openVoyage(page, "Escale");
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  for (let count = 0; count < 2; count++) {
    await work.click();
    await rest.click();
  }
  await openVoyage(page, "Carte");
  const passage = reverseMountain(page);
  await passage
    .getByRole("button", { name: "Franchir Reverse Mountain", exact: true })
    .click();
  await passage
    .getByRole("button", { name: "Confirmer le passage", exact: true })
    .click();
  await expect(islandCard(page, cape)).toContainText("Escale actuelle");
  await expect(patrol).toBeVisible();

  await page.reload();
  await expect(patrol).toBeFocused();
  await activate(
    patrol.getByRole("button", { name: "Patienter au mouillage", exact: true }),
  );
  const result = page.locator(".voyage-turn-result").filter({ has: resume });
  await expect(result).toBeFocused();
  await expect(result).toContainText("Patrouille de la Marine");
  await expect(result).toContainText(/Bilan.*énergie/);
  await expect(resume).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
    const [bounds, dockBounds] = await Promise.all([
      resume.boundingBox(),
      dock.boundingBox(),
    ]);
    if (!bounds || !dockBounds)
      throw new Error("Raccourci ou navigation hors écran.");
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(dockBounds.y);
  }

  await activate(resume);
  const logPose = passage.getByRole("heading", {
    name: "Log Pose",
    exact: true,
  });
  await expect(logPose).toBeFocused();
  await expect(passage).toContainText(/Encore 5 h de jeu avant Whisky Peak/);
  await activate(
    passage.getByRole("link", {
      name: "Se reposer pendant le réglage",
      exact: true,
    }),
  );
  await expect(rest).toBeFocused();
  await activate(rest);
  await activate(
    page.getByRole("link", { name: "Retour au Log Pose", exact: true }),
  );
  await expect(logPose).toBeFocused();
  await expect(passage).toContainText(/Log Pose réglé sur Whisky Peak/);

  const departure = coastalDeparture(page, whiskyPeak);
  await expect(departure).toBeEnabled();
  await activate(departure);
  await expect(islandCard(page, whiskyPeak)).toContainText("Escale actuelle");
});

test("finance le passage à Reverse Mountain et le retrouve après rechargement", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  const activate = (item: Locator) =>
    isMobile ? item.tap() : item.press("Enter");
  await setSail(page, "Pirate");
  await activate(
    page.getByRole("link", { name: "Cap vers Loguetown", exact: true }),
  );
  await expect(islandCard(page, gateway).getByRole("heading")).toBeFocused();
  await activate(coastalDeparture(page, gateway));
  await acceptEncounter(page);
  await openVoyage(page, "Escale");
  for (let purchase = 0; purchase < 2; purchase++) {
    await page.getByRole("button", { name: "Commercer", exact: true }).click();
    await acceptEncounter(page);
  }
  await page.getByRole("button", { name: "Se reposer", exact: true }).click();
  await activate(
    page.locator(".voyage-turn-result").getByRole("link", {
      name: "Passage de Reverse Mountain",
    }),
  );
  const passage = reverseMountain(page);
  const crossing = passage.getByRole("button", {
    name: "Franchir Reverse Mountain",
  });
  await expect(crossing).toBeDisabled();
  await expect(crossing).toHaveAccessibleDescription(/Pièces insuffisantes/);
  const earn = passage.getByRole("link", { name: "Travailler au quai" });
  await expect(earn).toBeInViewport({ ratio: 1 });
  await activate(earn);
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await expect(work).toBeFocused();
  await activate(work);
  await acceptEncounter(page);
  await page.reload();
  await expect(work).toBeFocused();
  await activate(page.getByRole("link", { name: "Retour à Reverse Mountain" }));
  await expect(
    passage.getByRole("heading", { name: "Reverse Mountain" }),
  ).toBeFocused();
  await expect(crossing).toBeEnabled();
  await expect(earn).toHaveCount(0);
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
  await expect(
    reverseMountain(page).getByRole("link", { name: "Travailler au quai" }),
  ).toHaveCount(0);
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
