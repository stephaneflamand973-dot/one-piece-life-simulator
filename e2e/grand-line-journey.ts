import { expect, type Page } from "@playwright/test";

export const drum = "Île de Drum";
export const nanohana = "Nanohana";
export const alubarna = "Alubarna";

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

export function rest(page: Page) {
  return page.getByRole("button", { name: "Se reposer", exact: true });
}

export async function settleEncounter(page: Page) {
  const encounter = page.locator(".voyage-encounter");
  if (await encounter.isVisible()) {
    await encounter.getByRole("button").last().click();
  }
}

export async function sailCoast(page: Page, destination: string) {
  await islandCard(page, destination)
    .getByRole("button", { name: `Naviguer vers ${destination}`, exact: true })
    .click();
  await expect(islandCard(page, destination)).toContainText("Escale actuelle");
  await settleEncounter(page);
}

export async function deliver(page: Page, completed: number) {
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
