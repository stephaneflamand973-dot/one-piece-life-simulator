import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

function valueFor(scope: Locator, label: string) {
  return scope
    .locator("dt")
    .filter({ hasText: new RegExp(`^${label}$`) })
    .locator("xpath=following-sibling::dd[1]");
}

async function readStat(page: Page, label: string) {
  const statistics = page.locator(
    "dl[aria-label='Statistiques du personnage']",
  );
  return Number(
    await valueFor(statistics, label).locator("strong").innerText(),
  );
}

function contacts(page: Page) {
  return page.getByRole("region", { name: "Contacts du port", exact: true });
}

test("gagne la confiance d’un contact et la retrouve dans un autre profil", async ({
  page,
  browser,
  baseURL,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("Escale-314");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();

  const panel = contacts(page);
  await openVoyage(page, "Port");
  await page
    .getByRole("navigation", { name: "Services du port" })
    .getByRole("link", { name: "Contacts", exact: true })
    .click();
  const title = panel.getByRole("heading", { name: "Contacts du port" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();

  const trust = valueFor(panel, "Confiance");
  const rank = valueFor(panel, "Relation");
  const help = panel.getByRole("button", {
    name: "Donner un coup de main",
    exact: true,
  });
  const meal = panel.getByRole("button", {
    name: "Partager un repas",
    exact: true,
  });
  const feedback = panel.getByRole("status", { name: "Suivi du contact" });
  const mara = panel.getByRole("heading", { name: "Mara", exact: true });
  await expect(mara).toBeVisible();
  await expect(trust).toHaveText("0 / 4");
  await expect(rank).toHaveText("Inconnu");
  await expect(meal).toBeDisabled();
  await expect(meal).toHaveAccessibleDescription(/Atteignez le rang Allié/);

  const initialEnergy = await readStat(page, "Énergie");
  await help.click();
  expect(await readStat(page, "Énergie")).toBe(initialEnergy - 8);
  await expect(page.locator(".voyage-clock")).toContainText("10 h");
  await expect(trust).toHaveText("1 / 4");
  await expect(rank).toHaveText("Connaissance");
  await expect(help).toBeDisabled();
  await expect(help).toHaveAccessibleDescription(
    /Vous avez déjà aidé aujourd’hui/,
  );
  await expect(meal).toBeDisabled();

  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  await openVoyage(page, "Escale");
  await rest.click();
  await rest.click();
  await openVoyage(page, "Port", "Contacts");
  await expect(help).toBeDisabled();
  await openVoyage(page, "Escale");
  await rest.click();
  await expect(page.locator(".voyage-clock")).toContainText("Jour 2");
  await openVoyage(page, "Port", "Contacts");
  await expect(help).toBeEnabled();
  await help.click();
  await expect(trust).toHaveText("2 / 4");
  await expect(rank).toHaveText("Allié");
  await expect(meal).toBeEnabled();
  await expect(panel.getByRole("button").first()).toHaveAccessibleName(
    "Partager un repas",
  );
  await expect(help).toBeDisabled();

  const beforeMeal = await readStat(page, "Énergie");
  const moraleBeforeMeal = await readStat(page, "Moral");
  await meal.click();
  expect(await readStat(page, "Énergie")).toBe(Math.min(100, beforeMeal + 12));
  expect(await readStat(page, "Moral")).toBe(
    Math.min(100, moraleBeforeMeal + 8),
  );
  await expect(meal).toBeDisabled();
  await expect(meal).toHaveAccessibleDescription(
    /Vous avez déjà reçu ce service aujourd’hui/,
  );
  await expect(feedback).toContainText("Partager un repas");
  await expect(panel.getByRole("button").first()).toHaveAccessibleName(
    "Partager un repas",
  );
  const journal = page.getByRole("list", { name: "Historique des événements" });
  await openVoyage(page, "Journal");
  await expect(
    journal.getByText("Mara · Partager un repas", { exact: true }),
  ).toBeVisible();

  await openVoyage(page, "Port", "Contacts");
  await page.reload();
  await expect(trust).toHaveText("2 / 4");
  await expect(help).toBeDisabled();
  await expect(meal).toBeDisabled();

  await page.getByRole("button", { name: "Sauvegardes", exact: true }).click();
  const saveDialog = page.getByRole("dialog", { name: "Sauvegardes" });
  const downloadPromise = page.waitForEvent("download");
  await saveDialog
    .getByRole("button", { name: "Exporter la sauvegarde" })
    .click();
  const download = await downloadPromise;
  const copy = await readFile(await download.path());
  const freshContext = await browser.newContext({ baseURL });
  try {
    const restored = await freshContext.newPage();
    await restored.goto("/");
    await restored
      .getByRole("button", { name: "Sauvegardes", exact: true })
      .click();
    await restored.getByLabel("Importer une sauvegarde").setInputFiles({
      name: download.suggestedFilename(),
      mimeType: "application/json",
      buffer: copy,
    });
    await openVoyage(restored, "Port", "Contacts");
    const restoredPanel = contacts(restored);
    await expect(valueFor(restoredPanel, "Confiance")).toHaveText("2 / 4");
    await expect(
      restoredPanel.getByRole("button", {
        name: "Partager un repas",
        exact: true,
      }),
    ).toBeDisabled();
  } finally {
    await freshContext.close();
  }
  await saveDialog.getByRole("button", { name: "Fermer", exact: true }).click();

  await openVoyage(page, "Carte");
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  await map
    .getByRole("button", { name: /^Naviguer vers / })
    .first()
    .click();
  await openVoyage(page, "Port", "Contacts");
  await expect(trust).toHaveText("0 / 4");
  await expect(rank).toHaveText("Inconnu");
  await expect(mara).toHaveCount(0);

  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
  await openVoyage(page, "Carte");
  await map
    .getByRole("button", { name: "Naviguer vers Port-Écume", exact: true })
    .click();
  await openVoyage(page, "Port", "Contacts");
  await expect(trust).toHaveText("2 / 4");
  await expect(rank).toHaveText("Allié");
  await expect(mara).toBeVisible();
});
