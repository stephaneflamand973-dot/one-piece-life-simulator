import { expect, test, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

async function startVoyage(page: Page, seed: string, harsh = false) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill(seed);
  if (harsh) {
    await page.getByText("Rude", { exact: true }).click();
    await page.getByText("Survie", { exact: true }).click();
  }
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

function islandCard(page: Page, island: string) {
  return chart(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: island, exact: true }),
    });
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

test("compare la côte et le large, navigue dans les rafales puis reprend au port", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startVoyage(page, "AUBE-271", true);

  await openVoyage(page, "Carte");
  await expect(
    chart(page).getByRole("heading", { name: "Carte des îles" }),
  ).toBeFocused();
  const island = "Moulins Gris";
  const card = islandCard(page, island);
  const coastal = card.getByRole("button", {
    name: `Naviguer vers ${island}`,
    exact: true,
  });
  const offshore = card.getByRole("button", {
    name: `Prendre le large vers ${island}`,
    exact: true,
  });
  const details = card.locator("details");
  const summary = details.locator("summary");

  await expect(coastal).toBeEnabled();
  await expect(summary).toHaveText("Passage au large");
  await expect(details).not.toHaveAttribute("open", "");
  await expect(offshore).toBeHidden();
  if (isMobile) await summary.tap();
  else await summary.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(offshore).toBeEnabled();
  await expect(details.getByText("Rafales", { exact: true })).toBeVisible();
  await expect(
    chart(page).locator(".voyage-chart-heading .voyage-cost"),
  ).toHaveText(/6 h\s*23 énergie\s*15 pièces/);
  await expect(details.locator(".voyage-cost")).toHaveText(
    /5 h\s*33 énergie\s*15 pièces/,
  );
  await expect(details).toContainText(/[−-]8 santé/);
  await expect(details).toContainText(/68\s*% de chance d’événement/);

  const clock = page.locator(".voyage-clock");
  await expect(clock).toHaveText(/Jour 1\s*08 h/);
  const health = await readStat(page, "Santé");
  const energy = await readStat(page, "Énergie");
  const coins = await readStat(page, "Pièces");
  if (isMobile) {
    const dimensions = await offshore.boundingBox();
    expect(dimensions?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await offshore.tap();
  } else {
    await offshore.press("Enter");
  }

  await expect(card).toContainText("Escale actuelle");
  await expect(clock).toHaveText(/Jour 1\s*13 h/);
  await expect(stat(page, "Santé")).toHaveText(String(health - 8));
  await expect(stat(page, "Énergie")).toHaveText(String(energy - 33));
  await expect(stat(page, "Pièces")).toHaveText(String(coins - 15));
  await openVoyage(page, "Journal");
  const journal = page.getByRole("list", { name: "Historique des événements" });
  const crossing = journal
    .getByRole("listitem")
    .filter({ hasText: `Traversée vers ${island}` });
  await expect(crossing).toContainText(/Passage au large/i);
  await expect(crossing).toContainText(/rafales/i);

  await openVoyage(page, "Carte");
  await page.reload();
  await expect(card).toContainText("Escale actuelle");
  await expect(clock).toHaveText(/Jour 1\s*13 h/);
  await expect(stat(page, "Santé")).toHaveText(String(health - 8));
  await openVoyage(page, "Journal");
  await expect(crossing).toHaveCount(1);
});

test("livre par le large lorsque la côte ne permet plus une remise à temps", async ({
  page,
}) => {
  await startVoyage(page, "Escale-314");
  const island = "Relais du Souffle";
  const contracts = page.getByRole("region", { name: "Contrats du port" });
  await openVoyage(page, "Port", "Contrats");
  await contracts
    .getByRole("button", {
      name: `Accepter le contrat pour ${island}`,
      exact: true,
    })
    .click();
  await openVoyage(page, "Escale");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  for (let turn = 0; turn < 4; turn += 1) await rest.click();
  await openVoyage(page, "Port", "Contrats");
  const active = contracts.getByRole("article");
  const remaining = active
    .getByText("Temps restant", { exact: true })
    .locator("xpath=following-sibling::dd[1]");
  await expect(remaining).toHaveText("5 h");

  await openVoyage(page, "Carte");
  const card = islandCard(page, island);
  await expect(
    card.getByText("Trop tard par la côte, même sans événement."),
  ).toBeVisible();
  await card.getByText("Passage au large", { exact: true }).click();
  await expect(
    card.getByText("Remise possible au large sans événement."),
  ).toBeVisible();
  await card
    .getByRole("button", {
      name: `Prendre le large vers ${island}`,
      exact: true,
    })
    .click();
  await expect(card).toContainText("Escale actuelle");
  await openVoyage(page, "Port", "Contrats");
  await expect(remaining).toHaveText("2 h");
  await contracts
    .getByRole("button", { name: "Livrer la cargaison", exact: true })
    .click();
  await expect(
    contracts.getByText("Livraisons terminées 1", { exact: true }),
  ).toBeVisible();
});

test("reprend la prévision du large après un repos", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startVoyage(page, "AUBE-271", true);
  await openVoyage(page, "Carte");
  const mill = islandCard(page, "Moulins Gris");
  await mill.locator("summary").click();
  await mill
    .getByRole("button", { name: "Prendre le large vers Moulins Gris" })
    .click();
  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "S’entraîner", exact: true }).click();
  expect(await readStat(page, "Énergie")).toBe(25);

  await openVoyage(page, "Carte");
  const pasture = islandCard(page, "Estive Bleue");
  const summary = pasture.locator("summary");
  await summary.click();
  await expect(
    pasture.getByRole("button", {
      name: "Naviguer vers Estive Bleue",
      exact: true,
    }),
  ).toBeEnabled();
  const offshore = pasture.getByRole("button", {
    name: "Prendre le large vers Estive Bleue",
    exact: true,
  });
  await expect(offshore).toBeDisabled();
  await expect(pasture.getByText("Houle", { exact: true })).toBeVisible();

  await pasture.getByRole("link", { name: "Se reposer", exact: true }).click();
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  await expect(rest).toBeFocused();
  await page.reload();
  await expect(rest).toBeFocused();
  await rest.click();
  expect(await readStat(page, "Énergie")).toBe(69);
  await page.reload();
  await expect(rest).toBeFocused();
  expect(await readStat(page, "Énergie")).toBe(69);
  await page
    .getByRole("link", { name: "Retour au passage au large", exact: true })
    .click();

  await expect(summary).toBeFocused();
  await expect(summary).toBeInViewport();
  await expect(pasture.locator("details")).toHaveAttribute("open", "");
  await expect(pasture.getByText("Houle", { exact: true })).toBeVisible();
  await expect(pasture.locator("details .voyage-cost")).toHaveText(
    /5 h\s*30 énergie\s*15 pièces/,
  );
  await expect(
    pasture.getByText("1 h de moins que par la côte."),
  ).toBeVisible();
  await expect(offshore).toBeEnabled();
  await offshore.click();
  await expect(pasture).toContainText("Escale actuelle");
  expect(await readStat(page, "Énergie")).toBe(39);
});
