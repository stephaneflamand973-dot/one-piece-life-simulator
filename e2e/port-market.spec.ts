import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

async function startVoyage(page: Page, merchant = false) {
  await page.goto("/");
  if (merchant) {
    await page.getByText("Histoire", { exact: true }).click();
    await page.getByRole("button", { name: "Personnage", exact: true }).click();
    await page.getByLabel("Carrière", { exact: true }).fill("Marchand");
  }
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await openVoyage(page, "Port", "Marché");
}

function market(page: Page) {
  return page.getByRole("region", { name: "Marché du port", exact: true });
}

function wallet(page: Page) {
  return page
    .locator("dt")
    .filter({ hasText: /^Pièces$/ })
    .locator("xpath=following-sibling::dd[1]");
}

async function readAmount(locator: Locator) {
  const text = await locator.innerText();
  const amount = /\d+/.exec(text.replace(/\s/g, ""))?.[0];
  if (!amount) throw new Error(`Montant illisible : ${text}`);
  return Number(amount);
}

async function readQuotes(panel: Locator) {
  const rows = panel
    .getByRole("table", { name: "Cours du port" })
    .locator("tbody tr");
  return Promise.all(
    (await rows.all()).map(async (row) => {
      const cells = row.getByRole("cell");
      const good = (await row.getByRole("rowheader").innerText()).trim();
      return {
        good,
        buy: await readAmount(cells.nth(0)),
        sell: await readAmount(cells.nth(1)),
        cargo: cells.nth(2),
      };
    }),
  );
}

async function selectTrade(panel: Locator, good: string, units: number) {
  await panel
    .getByRole("combobox", { name: "Marchandise", exact: true })
    .selectOption({ label: good });
  await panel
    .getByRole("spinbutton", { name: "Quantité", exact: true })
    .fill(String(units));
}

async function resolveEncounter(page: Page) {
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  if (await encounter.isVisible()) {
    await encounter.getByRole("button").last().click();
    await expect(encounter).toBeHidden();
  }
}

test("charge trois unités, reprend sa cale et revend à un port plus rémunérateur", async ({
  page,
}) => {
  await startVoyage(page);
  const panel = market(page);
  const buy = panel.getByRole("button", { name: "Acheter", exact: true });
  const sell = panel.getByRole("button", { name: "Vendre", exact: true });
  const originQuotes = await readQuotes(panel);
  const [good] = originQuotes.sort((a, b) => a.buy - b.buy);
  expect(good.sell).toBeLessThan(good.buy);
  const startingWallet = await readAmount(wallet(page));
  const clock = page.locator(".voyage-clock");
  const departureTime = await clock.innerText();
  await selectTrade(panel, good.good, 3);
  await expect(sell).toBeDisabled();

  const routeHint = panel
    .getByRole("link", { name: /^Voir .+ sur la carte$/ })
    .first();
  await expect(routeHint).toBeVisible();
  const destination = (await routeHint.innerText())
    .trim()
    .match(/^Voir (.+) sur la carte$/)?.[1];
  if (!destination) throw new Error("Conseil de revente sans destination.");
  await openVoyage(page, "Carte");
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  const fare = await readAmount(
    map.locator("#voyage-coastal-cost").getByText(/^\d+ pièces$/),
  );
  await openVoyage(page, "Port", "Marché");
  const destinationQuote = panel
    .getByRole("table", { name: "Cours des autres ports" })
    .getByRole("row")
    .filter({
      has: page.getByRole("rowheader", { name: destination, exact: true }),
    });
  const expectedSalePrice = await readAmount(
    destinationQuote.getByRole("cell").nth(0),
  );
  const margin = destinationQuote.getByRole("cell").nth(1);
  await expect(margin).toHaveText(
    `+${(expectedSalePrice - good.buy) * 3 - fare} pièces`,
  );
  const walletWithCargo = startingWallet - 3 * good.buy;
  expect(walletWithCargo).toBeGreaterThanOrEqual(fare);
  expect(walletWithCargo - 3 * good.buy).toBeLessThan(fare);
  await expect(wallet(page)).toHaveText(String(startingWallet));
  await expect(clock).toHaveText(departureTime, { useInnerText: true });
  await expect(good.cargo).toHaveText("0");
  await buy.click();
  await expect(wallet(page)).toHaveText(String(walletWithCargo));
  await expect(good.cargo).toHaveText("3");
  const cargoRouteHint = panel.getByRole("link", {
    name: `Voir ${destination} sur la carte`,
    exact: true,
  });
  await expect(
    panel.getByText(/Gain par rapport à une vente ici/i),
  ).toBeVisible();
  await expect(margin).toHaveText(
    `+${(expectedSalePrice - good.sell) * 3 - fare} pièces`,
  );
  await expect(cargoRouteHint).toBeVisible();

  await page.reload();
  await expect(good.cargo).toHaveText("3");
  await expect(wallet(page)).toHaveText(String(walletWithCargo));
  await selectTrade(panel, good.good, 3);

  await cargoRouteHint.click();
  const sail = map.getByRole("button", {
    name: `Naviguer vers ${destination}`,
    exact: true,
  });
  await expect(sail).toBeInViewport();
  await sail.click();
  const currentPort = map
    .getByRole("listitem")
    .filter({ hasText: "Escale actuelle" });
  await expect(
    currentPort.getByRole("heading", { name: destination, exact: true }),
  ).toBeVisible();
  await resolveEncounter(page);

  await openVoyage(page, "Port", "Marché");
  const destinationQuotes = await readQuotes(panel);
  const destinationGood = destinationQuotes.find(
    (quote) => quote.good === good.good,
  );
  if (!destinationGood)
    throw new Error("Marchandise absente du marché de destination.");
  expect(destinationGood.sell).toBeGreaterThan(good.buy);
  await selectTrade(panel, good.good, 3);
  const beforeSale = await readAmount(wallet(page));
  await sell.click();
  const proceeds = 3 * destinationGood.sell;
  await expect(wallet(page)).toHaveText(String(beforeSale + proceeds));
  expect(beforeSale + proceeds).toBeGreaterThan(startingWallet);
  await expect(destinationGood.cargo).toHaveText("0");
  await expect(sell).toBeDisabled();

  await openVoyage(page, "Journal");
  const journal = page.getByRole("list", { name: "Historique des événements" });
  await expect(
    journal.getByText("Achat au marché", { exact: true }),
  ).toBeVisible();
  await expect(
    journal.getByText("Vente au marché", { exact: true }),
  ).toBeVisible();
});

test("bloque une vente sans stock, un achat hors budget et une cale pleine", async ({
  page,
}) => {
  await startVoyage(page, true);
  const panel = market(page);
  const buy = panel.getByRole("button", { name: "Acheter", exact: true });
  const sell = panel.getByRole("button", { name: "Vendre", exact: true });
  const quotes = (await readQuotes(panel)).sort((a, b) => a.buy - b.buy);
  const cheapest = quotes[0];
  const dearest = quotes.at(-1)!;
  const startingWallet = await readAmount(wallet(page));

  await selectTrade(panel, dearest.good, 12);
  await expect(sell).toBeDisabled();
  await expect(sell).toHaveAccessibleDescription(
    /ne transportez pas cette quantité/i,
  );
  await expect(buy).toBeDisabled();
  await expect(buy).toHaveAccessibleDescription(/pièces insuffisantes/i);
  await expect(wallet(page)).toHaveText(String(startingWallet));

  await selectTrade(panel, cheapest.good, 12);
  await expect(buy).toBeEnabled();
  await buy.click();
  await expect(cheapest.cargo).toHaveText("12");
  await selectTrade(panel, cheapest.good, 1);
  await expect(buy).toBeDisabled();
  await expect(buy).toHaveAccessibleDescription(/cale/i);
  await expect(sell).toBeEnabled();

  await selectTrade(panel, cheapest.good, 2);
  await sell.click();
  await expect(cheapest.cargo).toHaveText("10");
  await selectTrade(panel, cheapest.good, 1);
  await expect(buy).toBeEnabled();
});

test("enchaîne un achat et la consultation des contrats depuis les rubriques du port", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startVoyage(page);
  const panel = market(page);
  const services = page.getByRole("navigation", { name: "Services du port" });
  const marketLink = services.getByRole("link", {
    name: "Marché",
    exact: true,
  });
  const contractsLink = services.getByRole("link", {
    name: "Contrats",
    exact: true,
  });
  const cheapest = (await readQuotes(panel)).sort((a, b) => a.buy - b.buy)[0];
  await selectTrade(panel, cheapest.good, 1);
  await panel.getByRole("button", { name: "Acheter", exact: true }).click();
  await expect(cheapest.cargo).toHaveText("1");
  await expect(services).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const bounds = await contractsLink.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    await contractsLink.tap();
  } else {
    await contractsLink.press("Enter");
  }

  const contractsTitle = page.getByRole("heading", {
    name: "Contrats du port",
    exact: true,
  });
  await expect(contractsTitle).toBeFocused();
  await expect(contractsTitle).toBeInViewport({ ratio: 1 });
  await expect(contractsLink).toHaveAttribute("aria-current", "page");
  const menuBounds = await services.boundingBox();
  const titleBounds = await contractsTitle.boundingBox();
  expect(titleBounds?.y).toBeGreaterThanOrEqual(
    (menuBounds?.y ?? 0) + (menuBounds?.height ?? 0),
  );

  if (isMobile) await marketLink.tap();
  else await marketLink.press("Enter");
  await expect(
    panel.getByRole("heading", { name: "Marché du port" }),
  ).toBeFocused();
  await expect(cheapest.cargo).toHaveText("1");
});
