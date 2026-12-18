import { expect, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

export const drum = "Île de Drum";
export const nanohana = "Nanohana";
export const alubarna = "Alubarna";
export const jaya = "Jaya";

export function chart(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

export function islandCard(page: Page, destination: string) {
  return chart(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: destination, exact: true }),
    });
}

export function caravan(page: Page, destination: string) {
  return islandCard(page, destination).getByRole("button", {
    name: `Prendre la caravane vers ${destination}`,
    exact: true,
  });
}

export function contracts(page: Page) {
  return page.getByRole("region", { name: "Contrats du port", exact: true });
}

export function offer(page: Page, destination: string) {
  return contracts(page).getByRole("button", {
    name: `Accepter le contrat pour ${destination}`,
    exact: true,
  });
}

export async function recover(page: Page) {
  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Se reposer", exact: true }).click();
}

async function followRestShortcut(
  page: Page,
  name: string,
  destination: string,
) {
  const shortcut = page
    .locator(".voyage-turn-result")
    .getByRole("link", { name, exact: true });
  await expect(shortcut).toBeInViewport({ ratio: 1 });
  await shortcut.click();
  await expect(
    islandCard(page, destination).getByRole("heading"),
  ).toBeFocused();
}

export async function takeFreight(page: Page, destination: string) {
  await openVoyage(page, "Port", "Contrats");
  await offer(page, destination).click();
}

export async function settleEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible()) {
    await encounter.getByRole("button").last().click();
  }
}

export async function sailCoast(page: Page, destination: string) {
  await openVoyage(page, "Carte");
  await islandCard(page, destination)
    .getByRole("button", { name: `Naviguer vers ${destination}`, exact: true })
    .click();
  await expect(islandCard(page, destination)).toContainText("Escale actuelle");
  await settleEncounter(page);
}

export async function deliver(page: Page, completed: number) {
  await openVoyage(page, "Port", "Contrats");
  await contracts(page)
    .getByRole("button", { name: "Livrer la cargaison", exact: true })
    .click();
  await expect(
    contracts(page).getByText(`Livraisons terminées ${completed}`, {
      exact: true,
    }),
  ).toBeVisible();
}

export async function reachDrum(page: Page) {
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
  await expect(islandCard(page, "Cap des Jumeaux")).toContainText(
    "Escale actuelle",
  );
  await settleEncounter(page);
  await recover(page);
  await followRestShortcut(page, "Cap vers Whisky Peak", "Whisky Peak");
  await sailCoast(page, "Whisky Peak");
  await chart(page)
    .getByRole("button", {
      name: "Relever le cap vers Little Garden",
      exact: true,
    })
    .click();
  await recover(page);
  await expect(page.locator(".voyage-turn-result")).toContainText(
    "Log Pose · encore 2 h",
  );
  await recover(page);
  await expect(page.locator(".voyage-turn-result")).toContainText(
    "Cap vers Little Garden",
  );
  await takeFreight(page, "Little Garden");
  await sailCoast(page, "Little Garden");
  await deliver(page, 1);
  await openVoyage(page, "Escale");
  await page
    .getByRole("link", { name: "Obtenir l’Eternal Pose de Drum", exact: true })
    .click();
  await expect(
    chart(page).getByRole("heading", {
      name: "Routes du Paradis",
      exact: true,
    }),
  ).toBeFocused();
  await chart(page)
    .getByRole("button", { name: "Aider les navigateurs", exact: true })
    .click();
  await sailCoast(page, drum);
}

export function jayaRoutes(page: Page) {
  return chart(page).getByRole("region", {
    name: "Routes de Jaya",
    exact: true,
  });
}

export async function reachJaya(page: Page, isMobile: boolean) {
  await reachDrum(page);

  const map = chart(page);
  const alabastaRoutes = map.getByRole("region", {
    name: "Routes d’Alabasta",
    exact: true,
  });
  const routes = jayaRoutes(page);
  const jayaShortcut = map.getByRole("link", {
    name: "Routes de Jaya",
    exact: true,
  });
  const jayaCard = islandCard(page, jaya);
  const chartJaya = routes.getByRole("button", {
    name: "Relever le cap vers Jaya",
    exact: true,
  });
  await expect(jayaShortcut).toHaveCount(0);
  await alabastaRoutes
    .getByRole("button", { name: /Relever.*Nanohana/ })
    .click();
  await recover(page);
  await takeFreight(page, nanohana);
  await sailCoast(page, nanohana);
  await deliver(page, 2);
  await openVoyage(page, "Carte");
  await alabastaRoutes
    .getByRole("button", { name: "Préparer les relais", exact: true })
    .click();
  await expect(jayaShortcut).toHaveCount(0);
  await recover(page);
  await followRestShortcut(page, "Caravane vers Alubarna", alubarna);
  await caravan(page, alubarna).click();
  await expect(islandCard(page, alubarna)).toContainText("Escale actuelle");
  await expect(alabastaRoutes).toContainText(
    "De retour à Nanohana, vous pourrez relever le cap vers Jaya.",
  );
  await expect(jayaShortcut).toHaveCount(0);
  await recover(page);
  await followRestShortcut(page, "Retour à Nanohana", nanohana);
  await caravan(page, nanohana).click();
  await expect(islandCard(page, nanohana)).toContainText("Escale actuelle");
  await recover(page);
  await openVoyage(page, "Carte");

  await expect(jayaCard).toHaveCount(0);
  if (isMobile) await jayaShortcut.tap();
  else await jayaShortcut.press("Enter");
  await expect(
    routes.getByRole("heading", { name: "Routes de Jaya" }),
  ).toBeFocused();
  if (isMobile) {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    expect((await chartJaya.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  const beforeChart = await readClock(page);
  const chartEnergy = await readStat(page, "Énergie");
  if (isMobile) await chartJaya.tap();
  else await chartJaya.press("Enter");
  expect(await readClock(page)).toBe(beforeChart + 2);
  expect(await readStat(page, "Énergie")).toBe(chartEnergy - 8);
  await expect(jayaCard).toBeVisible();
  await page.reload();
  await expect(islandCard(page, nanohana)).toContainText("Escale actuelle");
  await expect(chartJaya).toHaveCount(0);
  await openVoyage(page, "Port", "Contrats");
  await expect(offer(page, jaya)).toHaveAccessibleDescription(
    /Après la caution, il vous manquera 1 pièce pour partir\./,
  );
  await sailCoast(page, jaya);
  await expect(
    islandCard(page, alubarna).getByRole("button", {
      name: "Naviguer vers Alubarna",
      exact: true,
    }),
  ).toBeDisabled();
  await openVoyage(page, "Port", "Contrats");
  await expect(offer(page, alubarna)).toHaveCount(0);
  await openVoyage(page, "Carte");
}

export async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const [, day, hour] = /Jour\s+(\d+)\s+(\d+)\s*h/.exec(clock) ?? [];
  if (!day || !hour) throw new Error(`Horloge du carnet illisible : ${clock}`);
  return (Number(day) - 1) * 24 + Number(hour);
}

export async function readStat(page: Page, name: string) {
  const value = await page
    .getByLabel("Statistiques du personnage", { exact: true })
    .locator("dt")
    .filter({ hasText: new RegExp(`^${name}$`) })
    .locator("xpath=following-sibling::dd[1]")
    .locator("strong")
    .innerText();
  return Number(value.replace(/\s/g, ""));
}
