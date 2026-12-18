import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

async function startVoyage(page: Page, fast = false) {
  await page.goto("/");
  if (fast) await page.getByText("Rapide", { exact: true }).click();
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function contractsPanel(page: Page) {
  return page.getByRole("region", { name: "Contrats du port", exact: true });
}

function wallet(page: Page) {
  return page
    .locator("dt")
    .filter({ hasText: /^Pièces$/ })
    .locator("xpath=following-sibling::dd[1]");
}

async function readWallet(page: Page) {
  return Number((await wallet(page).innerText()).replace(/\s/g, ""));
}

async function readOfferAmount(offer: Locator, label: string) {
  const content = await offer
    .locator("dt")
    .filter({ hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd[1]")
    .innerText();
  const value = /^(\d+)\s+pièces$/i.exec(content)?.[1];
  if (!value) throw new Error(`${label} sans montant affiché dans l’offre.`);
  return Number(value);
}

async function selectOffer(page: Page) {
  await openVoyage(page, "Port", "Contrats");
  const contracts = contractsPanel(page);
  const accept = contracts
    .getByRole("button", { name: /^Accepter le contrat pour / })
    .first();
  await expect(accept).toBeEnabled();
  const acceptLabel = await accept.getAttribute("aria-label");
  if (!acceptLabel) throw new Error("Offre sans destination annoncée.");
  const destination = acceptLabel.slice("Accepter le contrat pour ".length);
  const offer = contracts.getByRole("article").filter({
    has: page.getByRole("button", { name: acceptLabel, exact: true }),
  });
  const cargo = await offer.getByRole("heading").innerText();
  const deposit = await readOfferAmount(offer, "Caution");
  const reward = await readOfferAmount(offer, "Récompense");
  const startingWallet = await readWallet(page);

  await accept.click();
  await expect(wallet(page)).toHaveText(String(startingWallet - deposit));
  return { cargo, destination, deposit, reward, startingWallet };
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

test("livre un contrat repris après rechargement et touche la récompense une seule fois", async ({
  page,
}) => {
  await startVoyage(page);
  const { cargo, destination, deposit, reward, startingWallet } =
    await selectOffer(page);
  const contracts = contractsPanel(page);
  const deliver = contracts.getByRole("button", {
    name: "Livrer la cargaison",
    exact: true,
  });
  const active = contracts.getByRole("article", { name: cargo, exact: true });
  await expect(active.getByText(cargo, { exact: true })).toBeVisible();
  await expect(active).toContainText(destination);
  await expect(active).toContainText(/échéance/i);
  await expect(deliver).toBeDisabled();

  await page.reload();
  await expect(active.getByText(cargo, { exact: true })).toBeVisible();
  await expect(active).toContainText(destination);
  await expect(wallet(page)).toHaveText(String(startingWallet - deposit));
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  const route = map.getByRole("button", {
    name: `Naviguer vers ${destination}`,
    exact: true,
  });
  await active
    .getByRole("link", { name: "Voir la destination sur la carte" })
    .click();
  await expect(route).toBeInViewport();
  await route.click();
  const currentIsland = map
    .getByRole("listitem")
    .filter({ hasText: "Escale actuelle" });
  await expect(
    currentIsland.getByRole("heading", { name: destination, exact: true }),
  ).toBeVisible();
  await resolveEncounter(page);
  await currentIsland
    .getByRole("link", { name: "Remettre le fret", exact: true })
    .click();
  await expect(
    contracts.getByRole("heading", { name: "Contrats du port", exact: true }),
  ).toBeFocused();
  await expect(deliver).toBeEnabled();

  const beforeDelivery = await readWallet(page);
  await deliver.click();
  await expect(wallet(page)).toHaveText(
    String(beforeDelivery + reward + deposit),
  );
  await expect(deliver).toHaveCount(0);
  const completed = contracts.getByText("Livraisons terminées 1", {
    exact: true,
  });
  await expect(completed).toBeVisible();
  await openVoyage(page, "Journal");
  const journalEntry = page
    .getByRole("list", { name: "Historique des événements" })
    .getByRole("listitem")
    .filter({ has: page.getByText("Contrat livré", { exact: true }) });
  await expect(journalEntry).toHaveCount(1);
  await expect(journalEntry).toContainText(cargo);

  await page.reload();
  await expect(wallet(page)).toHaveText(
    String(beforeDelivery + reward + deposit),
  );
  await expect(journalEntry).toHaveCount(1);
  await openVoyage(page, "Port", "Contrats");
  await expect(deliver).toHaveCount(0);
  await expect(completed).toBeVisible();
});

test("finance une traversée depuis la destination du contrat puis retrouve son départ", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  const activate = (item: Locator) =>
    isMobile ? item.tap() : item.press("Enter");
  await startVoyage(page);
  const trade = page.getByRole("button", { name: "Commercer", exact: true });
  for (let purchase = 0; purchase < 3; purchase++) await activate(trade);
  expect(await readWallet(page)).toBe(8);
  const { destination } = await selectOffer(page);
  await activate(
    contractsPanel(page).getByRole("link", {
      name: "Voir la destination sur la carte",
    }),
  );
  const heading = page.getByRole("heading", { name: destination, exact: true });
  const card = page.getByRole("listitem").filter({ has: heading });
  const sail = card.getByRole("button", {
    name: `Naviguer vers ${destination}`,
  });
  const earn = card.getByRole("link", { name: "Travailler", exact: true });
  await expect(sail).toBeDisabled();
  await expect(card).toContainText(/10 pièces.*Pièces insuffisantes/);
  await expect(earn).toBeInViewport({ ratio: 1 });
  await activate(earn);
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await expect(work).toBeFocused();
  await activate(work);
  await resolveEncounter(page);
  await page.reload();
  await activate(
    page.getByRole("link", { name: "Retour à l’escale", exact: true }),
  );
  await expect(heading).toBeFocused();
  await expect(earn).toHaveCount(0);
  await expect(sail).toBeEnabled();
  await activate(sail);
  await resolveEncounter(page);
  await expect(
    card.getByRole("link", { name: "Remettre le fret" }),
  ).toBeVisible();
});

test("suit le délai du fret depuis Escale jusqu’à l’abandon", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startVoyage(page, true);
  const { deposit, destination, startingWallet } = await selectOffer(page);
  await openVoyage(page, "Escale");

  const activities = page.getByRole("region", {
    name: "Activités",
    exact: true,
  });
  const freight = activities.locator('a[href="#voyage-contracts-title"]');
  const rest = activities.getByRole("button", {
    name: "Se reposer",
    exact: true,
  });
  const takeRest = () => (isMobile ? rest.tap() : rest.click());
  await expect(freight).toContainText(`Fret vers ${destination}`);
  await takeRest();
  await takeRest();
  await expect(freight).toContainText("13 h restantes");
  const deadlineWarning = "Cette action fera expirer le fret.";
  await expect(rest).not.toContainText(deadlineWarning);

  await takeRest();
  await expect(freight).toContainText("4 h restantes");
  await expect(rest).toBeEnabled();
  await expect(rest).toHaveAccessibleDescription(
    /Cette action fera expirer le fret/,
  );
  await page.reload();
  await expect(freight).toContainText(`Fret vers ${destination}`);
  await expect(freight).toContainText("4 h restantes");
  await expect(rest).toContainText(deadlineWarning);

  await takeRest();
  await expect(freight).toContainText("Délai expiré");
  await expect(rest).not.toContainText(deadlineWarning);
  await expect(freight).toBeVisible();
  if (isMobile) await freight.tap();
  else await freight.click();

  const contracts = contractsPanel(page);
  const expired = contracts.getByText("Délai expiré", { exact: true });
  const deliver = contracts.getByRole("button", {
    name: "Livrer la cargaison",
    exact: true,
  });
  await expect(expired).toBeVisible();
  await expect(deliver).toBeDisabled();
  await expect(wallet(page)).toHaveText(String(startingWallet - deposit));

  await contracts
    .getByRole("button", { name: "Abandonner le contrat", exact: true })
    .click();
  await expect(
    contracts.getByRole("button", { name: "Annuler", exact: true }),
  ).toBeFocused();
  await expect(
    contracts.getByText(`La caution de ${deposit} pièces sera perdue.`),
  ).toBeVisible();
  await contracts
    .getByRole("button", { name: "Confirmer l’abandon", exact: true })
    .click();
  await expect(deliver).toHaveCount(0);
  await expect(wallet(page)).toHaveText(String(startingWallet - deposit));
  await openVoyage(page, "Escale");
  await expect(freight).toHaveCount(0);
});
