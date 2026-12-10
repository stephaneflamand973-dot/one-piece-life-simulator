import { expect, test, type Page } from "@playwright/test";
import {
  alubarna,
  caravan,
  chart,
  contracts,
  deliver,
  drum,
  islandCard,
  nanohana,
  offer,
  reachDrum,
  recover,
  readClock,
  readStat,
  sailCoast,
  takeFreight,
} from "./grand-line-journey";
import { openVoyage } from "./voyage-navigation";

async function restUntil(page: Page, canLeave: (hour: number) => boolean) {
  for (let count = 0; count < 4; count += 1) {
    if (canLeave((await readClock(page)) % 24)) return;
    await recover(page);
  }
  throw new Error("Créneau de départ introuvable après les repos.");
}

async function checkPurchaseForecast(page: Page) {
  await openVoyage(page, "Port", "Marché");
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
  await openVoyage(page, "Carte");
  await expect(coast).toContainText(new RegExp(`${currentEnergy} énergie`));
  await openVoyage(page, "Port", "Marché");
  await market.getByLabel("Marchandise", { exact: true }).selectOption("tea");
  await buy.click();
  expect((await readClock(page)) % 24).toBe(hour + 1);
  await openVoyage(page, "Carte");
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
  await recover(page);
  await takeFreight(page, nanohana);
  await sailCoast(page, nanohana);
  await deliver(page, 2);

  await openVoyage(page, "Carte");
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
  await openVoyage(page, "Équipage", "Dons");
  await gifts
    .getByRole("button", { name: "Choisir Souffle des alizés", exact: true })
    .click();
  await restUntil(page, (hour) => hour >= 6 && hour <= 11);
  await openVoyage(page, "Carte");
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
  await openVoyage(page, "Équipage", "Dons");
  await expect(gifts).toContainText("Don disponible aujourd’hui");

  await openVoyage(page, "Carte");
  await page.reload();
  await expect(islandCard(page, alubarna)).toContainText("Escale actuelle");
  await expect(caravan(page, nanohana)).toBeEnabled();
  await checkPurchaseForecast(page);
  const inlandOffer = offer(page, nanohana);
  await openVoyage(page, "Port", "Contrats");
  await expect(
    contracts(page).getByRole("button", { name: /^Accepter le contrat pour / }),
  ).toHaveCount(1);
  await restUntil(page, (hour) => hour >= 23 || hour < 5);
  await openVoyage(page, "Port", "Contrats");
  await inlandOffer.click();
  await openVoyage(page, "Carte");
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
  await expect(contracts(page)).toContainText(/Livraisons terminées\s*3/);
  await openVoyage(page, "Carte");
  await expect(islandCard(page, nanohana)).toContainText("Escale actuelle");
  await expect(relays).toHaveCount(0);
});
