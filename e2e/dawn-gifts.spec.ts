import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const firstPort = "Relais du Souffle";
const startingPort = "Port-Écume";

async function startVoyage(page: Page, survival = false) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("AUBE-271");
  if (survival) await page.getByText("Survie", { exact: true }).click();
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function gifts(page: Page) {
  return page.getByRole("region", { name: "Dons de l’Aube", exact: true });
}

function chooseGift(page: Page, name: string) {
  return gifts(page).getByRole("button", {
    name: `Choisir ${name}`,
    exact: true,
  });
}

function chart(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

function islandCard(page: Page, island: string) {
  return chart(page)
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: island, exact: true }) });
}

async function sailCoast(page: Page, island: string) {
  await openVoyage(page, "Carte");
  const card = islandCard(page, island);
  await card
    .getByRole("button", { name: `Naviguer vers ${island}`, exact: true })
    .click();
  await expect(card).toContainText("Escale actuelle");
}

async function resolveEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
}

function journal(page: Page) {
  return page.getByRole("list", { name: "Historique des événements" });
}

function stat(page: Page, label: string) {
  return page
    .locator("dl[aria-label='Statistiques du personnage']")
    .locator("dt")
    .filter({ hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd[1]")
    .locator("strong");
}

async function readStat(page: Page, label: string) {
  return Number((await stat(page, label).innerText()).replace(/\s/g, ""));
}

async function energyCost(cost: Locator) {
  const displayed = await cost.innerText();
  const energy = /(\d+)\s*énergie/.exec(displayed)?.[1];
  if (energy === undefined)
    throw new Error(`Coût en énergie illisible : ${displayed}`);
  return Number(energy);
}

async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const [, day, hour] = /Jour\s+(\d+)\s+(\d+)\s*h/.exec(clock) ?? [];
  if (!day || !hour) throw new Error(`Heure du carnet illisible : ${clock}`);
  return { day: Number(day), hour: Number(hour) };
}

test("débloque un don de soin et conserve le quota en changeant de don", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startVoyage(page, true);
  const panel = gifts(page);
  const spring = chooseGift(page, "Source claire");
  const echo = chooseGift(page, "Mémoire des pierres");
  const invoke = panel.getByRole("button", {
    name: "Puiser à la source",
    exact: true,
  });

  await openVoyage(page, "Équipage", "Dons");
  await expect(
    panel.getByRole("heading", { name: "Dons de l’Aube", exact: true }),
  ).toBeFocused();
  await expect(panel).toContainText(/1\s*\/\s*2 îles découvertes/);
  await expect(spring).toBeDisabled();
  await expect(echo).toBeDisabled();

  await sailCoast(page, firstPort);
  await resolveEncounter(page);
  await openVoyage(page, "Équipage", "Dons");
  await expect(spring).toBeEnabled();
  const beforeChoice = await readClock(page);
  if (isMobile) {
    expect((await spring.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await spring.tap();
  } else {
    await spring.press("Enter");
  }
  expect(await readClock(page)).toEqual({
    day: beforeChoice.day,
    hour: beforeChoice.hour + 1,
  });
  await expect(invoke).toBeEnabled();
  await expect(echo).toBeDisabled();
  await expect(invoke).toHaveAccessibleDescription(
    /1\s*h.*\+12 santé.*\+10 énergie/,
  );

  const health = await readStat(page, "Santé");
  const energy = await readStat(page, "Énergie");
  const beforeInvocation = await readClock(page);
  await invoke.click();
  expect(await readClock(page)).toEqual({
    day: beforeInvocation.day,
    hour: beforeInvocation.hour + 1,
  });
  await expect(stat(page, "Santé")).toHaveText(String(health + 12));
  await expect(stat(page, "Énergie")).toHaveText(String(energy + 10));
  await expect(invoke).toBeDisabled();
  await expect(
    panel.getByText("Don utilisé aujourd’hui", { exact: true }),
  ).toBeVisible();
  await openVoyage(page, "Journal");
  await expect(
    journal(page).getByText("Puiser à la source", { exact: true }),
  ).toHaveCount(1);

  await openVoyage(page, "Équipage", "Dons");
  await page.reload();
  await expect(invoke).toBeDisabled();
  await expect(
    panel.getByText("Don utilisé aujourd’hui", { exact: true }),
  ).toBeVisible();
  await openVoyage(page, "Escale");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  for (let turn = 0; turn < 4 && (await readClock(page)).day === 1; turn += 1)
    await rest.click();
  expect((await readClock(page)).day).toBe(2);
  await page.getByRole("button", { name: "S’entraîner", exact: true }).click();
  await resolveEncounter(page);
  await openVoyage(page, "Équipage", "Dons");
  await invoke.click();
  await expect(echo).toBeEnabled();
  await echo.click();
  const invokeEcho = panel.getByRole("button", {
    name: "Écouter les pierres",
    exact: true,
  });
  await expect(invokeEcho).toBeDisabled();
  await expect(
    panel.getByText("Don utilisé aujourd’hui", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(invokeEcho).toBeDisabled();
});

test("applique le souffle à la première traversée puis rend le coût normal", async ({
  page,
}) => {
  await startVoyage(page);
  await sailCoast(page, firstPort);
  await resolveEncounter(page);

  const coastalCost = chart(page).locator(".voyage-chart-heading .voyage-cost");
  const originalCoast = await energyCost(coastalCost);
  const returnCard = islandCard(page, startingPort);
  const details = returnCard.locator("details");
  await details.locator("summary").click();
  const offshoreCost = details.locator(".voyage-cost");
  const originalOffshore = await energyCost(offshoreCost);

  await openVoyage(page, "Équipage", "Dons");
  await chooseGift(page, "Souffle des alizés").click();
  await expect(
    gifts(page).getByText("Don disponible aujourd’hui", { exact: true }),
  ).toBeVisible();
  await openVoyage(page, "Carte");
  expect(await energyCost(coastalCost)).toBe(originalCoast - 8);
  expect(await energyCost(offshoreCost)).toBe(originalOffshore - 8);
  const beforeOffshore = await readStat(page, "Énergie");
  await returnCard
    .getByRole("button", {
      name: `Prendre le large vers ${startingPort}`,
      exact: true,
    })
    .click();
  await expect(returnCard).toContainText("Escale actuelle");
  await expect(stat(page, "Énergie")).toHaveText(
    String(beforeOffshore - originalOffshore + 8),
  );
  expect(await energyCost(coastalCost)).toBe(originalCoast);
  await openVoyage(page, "Journal");
  const journalEntry = journal(page)
    .getByRole("listitem")
    .filter({ hasText: `Traversée vers ${startingPort}` });
  await expect(journalEntry).toContainText(/Souffle des alizés/i);

  await page.reload();
  await resolveEncounter(page);
  await openVoyage(page, "Équipage", "Dons");
  await expect(
    gifts(page).getByText("Don utilisé aujourd’hui", { exact: true }),
  ).toBeVisible();
  expect((await readClock(page)).day).toBe(1);
  const beforeCoast = await readStat(page, "Énergie");
  await sailCoast(page, firstPort);
  await expect(stat(page, "Énergie")).toHaveText(
    String(beforeCoast - originalCoast),
  );
});
