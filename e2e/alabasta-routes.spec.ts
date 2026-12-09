import { expect, test, type Page } from "@playwright/test";

const drum = "Île de Drum";
const nanohana = "Nanohana";
const alubarna = "Alubarna";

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

function caravan(page: Page, destination: string) {
  return islandCard(page, destination).getByRole("button", {
    name: `Prendre la caravane vers ${destination}`,
    exact: true,
  });
}

function contracts(page: Page) {
  return page.getByRole("region", { name: "Contrats du port", exact: true });
}

function offer(page: Page, destination: string) {
  return contracts(page).getByRole("button", {
    name: `Accepter le contrat pour ${destination}`,
    exact: true,
  });
}

function rest(page: Page) {
  return page.getByRole("button", { name: "Se reposer", exact: true });
}

async function settleEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible()) {
    await encounter.getByRole("button").last().click();
  }
}

async function sailCoast(page: Page, destination: string) {
  await islandCard(page, destination)
    .getByRole("button", { name: `Naviguer vers ${destination}`, exact: true })
    .click();
  await expect(islandCard(page, destination)).toContainText("Escale actuelle");
  await settleEncounter(page);
}

async function deliver(page: Page, completed: number) {
  await contracts(page)
    .getByRole("button", { name: "Livrer la cargaison", exact: true })
    .click();
  await expect(
    contracts(page).getByText(`Livraisons terminées ${completed}`, {
      exact: true,
    }),
  ).toBeVisible();
}

async function reachDrum(page: Page) {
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
  await page.getByRole("button", { name: "Travailler", exact: true }).click();
  await settleEncounter(page);
  await chart(page)
    .getByRole("button", { name: "Franchir Reverse Mountain", exact: true })
    .click();
  await chart(page)
    .getByRole("button", { name: "Confirmer le passage", exact: true })
    .click();
  await expect(islandCard(page, "Cap des Jumeaux")).toContainText(
    "Escale actuelle",
  );
  await settleEncounter(page);
  await rest(page).click();
  await sailCoast(page, "Whisky Peak");
  await chart(page)
    .getByRole("button", {
      name: "Relever le cap vers Little Garden",
      exact: true,
    })
    .click();
  await rest(page).click();
  await rest(page).click();
  await offer(page, "Little Garden").click();
  await sailCoast(page, "Little Garden");
  await deliver(page, 1);
  await chart(page)
    .getByRole("button", { name: "Aider les navigateurs", exact: true })
    .click();
  await sailCoast(page, drum);
}

async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const [, day, hour] = /Jour\s+(\d+)\s+(\d+)\s*h/.exec(clock) ?? [];
  if (!day || !hour) throw new Error(`Horloge du carnet illisible : ${clock}`);
  return (Number(day) - 1) * 24 + Number(hour);
}

async function readStat(page: Page, name: string) {
  const value = await page
    .getByLabel("Statistiques du personnage", { exact: true })
    .locator("dt")
    .filter({ hasText: new RegExp(`^${name}$`) })
    .locator("xpath=following-sibling::dd[1]")
    .locator("strong")
    .innerText();
  return Number(value.replace(/\s/g, ""));
}

async function restUntil(page: Page, canLeave: (hour: number) => boolean) {
  for (let count = 0; count < 4; count += 1) {
    if (canLeave((await readClock(page)) % 24)) return;
    await rest(page).click();
  }
  throw new Error("Créneau de départ introuvable après les repos.");
}

async function checkPurchaseForecast(page: Page) {
  const market = page.getByRole("region", {
    name: "Marché du port",
    exact: true,
  });
  const buy = market.getByRole("button", { name: "Acheter", exact: true });
  const sell = market.getByRole("button", { name: "Vendre", exact: true });
  let hour = (await readClock(page)) % 24;
  for (
    let transactions = 0;
    transactions < 12 && hour !== 5 && hour !== 17;
    transactions += 1
  ) {
    await ((await sell.isEnabled()) ? sell : buy).click();
    hour = (await readClock(page)) % 24;
  }
  expect([5, 17]).toContain(hour);
  await market.getByLabel("Marchandise", { exact: true }).selectOption("tea");
  const departureEnergy = hour === 5 ? 26 : 20;
  const currentEnergy = hour === 5 ? 20 : 26;
  const coast = islandCard(page, nanohana);
  await expect(market).toContainText(
    new RegExp(`Caravane · 8 h · ${departureEnergy} énergie · 12 pièces`),
  );
  await expect(coast).toContainText(new RegExp(`${currentEnergy} énergie`));
  await buy.click();
  expect((await readClock(page)) % 24).toBe(hour + 1);
  await expect(coast).toContainText(new RegExp(`${departureEnergy} énergie`));
}

test("ouvre Alabasta, livre par caravane et vérifie l’effet de la chaleur", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await reachDrum(page);

  const routes = chart(page).getByRole("region", {
    name: "Routes d’Alabasta",
    exact: true,
  });
  const chartRoute = routes.getByRole("button", { name: /Relever.*Nanohana/ });
  await expect(islandCard(page, nanohana)).toHaveCount(0);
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
  await page.reload();
  await expect(islandCard(page, drum)).toContainText("Escale actuelle");
  await expect(routes.getByRole("link", { name: /Nanohana/ })).toBeVisible();
  await rest(page).click();
  await offer(page, nanohana).click();
  await sailCoast(page, nanohana);
  await deliver(page, 2);

  await expect(islandCard(page, alubarna)).toHaveCount(0);
  const oases = routes.getByRole("button", {
    name: "Ravitailler les oasis",
    exact: true,
  });
  const relays = routes.getByRole("button", {
    name: "Préparer les relais",
    exact: true,
  });
  await expect(relays).toBeEnabled();
  const beforeMission = await readClock(page);
  const missionEnergy = await readStat(page, "Énergie");
  const missionReputation = await readStat(page, "Réputation");
  const missionMorale = await readStat(page, "Moral");
  await oases.click();
  expect(await readClock(page)).toBe(beforeMission + 4);
  expect(await readStat(page, "Énergie")).toBe(missionEnergy - 18);
  expect(await readStat(page, "Réputation")).toBe(
    Math.min(100, missionReputation + 4),
  );
  expect(await readStat(page, "Moral")).toBe(Math.min(100, missionMorale + 3));
  await expect(
    routes.getByRole("button", {
      name: "Préparer les relais",
      disabled: false,
    }),
  ).toHaveCount(0);

  const gifts = page.getByRole("region", {
    name: "Dons de l’Aube",
    exact: true,
  });
  await gifts
    .getByRole("button", { name: "Choisir Souffle des alizés", exact: true })
    .click();
  await restUntil(page, (hour) => hour >= 6 && hour <= 11);
  const hotDeparture = caravan(page, alubarna);
  await expect(hotDeparture).toBeEnabled();
  const alubarnaCard = islandCard(page, alubarna);
  await expect(alubarnaCard).toContainText(/Chaleur du désert.*\+6 énergie/);
  await expect(alubarnaCard).toContainText(/[−-]4 santé/);
  await expect(alubarnaCard).not.toContainText(
    /Passage au large|chance d’événement/,
  );
  const beforeHot = await readClock(page);
  const hotEnergy = await readStat(page, "Énergie");
  const hotHealth = await readStat(page, "Santé");
  const hotCoins = await readStat(page, "Pièces");
  if (isMobile) await hotDeparture.tap();
  else await hotDeparture.press("Enter");
  expect(await readClock(page)).toBe(beforeHot + 8);
  expect(await readStat(page, "Énergie")).toBe(hotEnergy - 26);
  expect(await readStat(page, "Santé")).toBe(hotHealth - 4);
  expect(await readStat(page, "Pièces")).toBe(hotCoins - 12);
  await expect(islandCard(page, alubarna)).toContainText("Escale actuelle");
  await expect(page.locator(".voyage-encounter")).toHaveCount(0);
  await expect(gifts).toContainText("Don disponible aujourd’hui");

  await page.reload();
  await expect(islandCard(page, alubarna)).toContainText("Escale actuelle");
  await expect(caravan(page, nanohana)).toBeEnabled();
  await checkPurchaseForecast(page);
  const inlandOffer = offer(page, nanohana);
  await expect(
    contracts(page).getByRole("button", { name: /^Accepter le contrat pour / }),
  ).toHaveCount(1);
  await restUntil(page, (hour) => hour >= 23 || hour < 5);
  await inlandOffer.click();
  const coastCard = islandCard(page, nanohana);
  await expect(coastCard).toContainText(/Départ aux heures fraîches/i);
  const beforeFresh = await readClock(page);
  const freshEnergy = await readStat(page, "Énergie");
  const freshHealth = await readStat(page, "Santé");
  await caravan(page, nanohana).click();
  expect(await readClock(page)).toBe(beforeFresh + 8);
  expect(await readStat(page, "Énergie")).toBe(freshEnergy - 20);
  expect(await readStat(page, "Santé")).toBe(freshHealth);
  await deliver(page, 3);
  await page.reload();
  await expect(islandCard(page, nanohana)).toContainText("Escale actuelle");
  await expect(contracts(page)).toContainText(/Livraisons terminées\s*3/);
  await expect(relays).toHaveCount(0);
});
