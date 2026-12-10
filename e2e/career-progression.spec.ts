import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

async function startVoyage(page: Page, career?: string) {
  await page.goto("/");
  if (career) {
    await page.getByRole("button", { name: "Personnage", exact: true }).click();
    await page.getByLabel("Carrière", { exact: true }).fill(career);
  }
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function description(scope: Locator, term: string) {
  return scope
    .locator("dt")
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator("xpath=following-sibling::dd[1]");
}

async function readStat(page: Page, label: string) {
  const stat = await description(
    page.locator("dl[aria-label='Statistiques du personnage']"),
    label,
  ).innerText();
  const value = /^\d+/.exec(stat)?.[0];
  if (!value) throw new Error(`Statistique illisible : ${stat}`);
  return Number(value);
}

async function readClock(page: Page) {
  const clock = await page.locator(".voyage-clock").innerText();
  const time = /Jour (\d+)\s+(\d+) h/.exec(clock);
  if (!time) throw new Error(`Heure illisible : ${clock}`);
  return 24 * (Number(time[1]) - 1) + Number(time[2]);
}

function careerPanel(page: Page) {
  return page.getByRole("region", {
    name: "Progression de carrière",
    exact: true,
  });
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

async function sail(page: Page, destination?: string) {
  await openVoyage(page, "Carte");
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  const route = destination
    ? map.getByRole("button", {
        name: `Naviguer vers ${destination}`,
        exact: true,
      })
    : map.getByRole("button", { name: /^Naviguer vers / }).first();
  const label = await route.getAttribute("aria-label");
  if (!label) throw new Error("Voyage sans destination annoncée.");
  await route.click();
  const currentPort = map
    .getByRole("listitem")
    .filter({ hasText: "Escale actuelle" });
  await expect(
    currentPort.getByRole("heading", {
      name: label.slice("Naviguer vers ".length),
      exact: true,
    }),
  ).toBeVisible();
  await resolveEncounter(page);
}

test("progresse comme cartographe, retrouve son rang et pratique sa spécialité", async ({
  page,
}) => {
  await startVoyage(page);
  await openVoyage(page, "Équipage", "Carrière");
  const panel = careerPanel(page);
  const rank = description(panel, "Rang");
  const points = description(panel, "Points de carrière");
  const specialty = panel.getByRole("button", {
    name: "Relever le littoral",
    exact: true,
  });
  await expect(rank).toHaveText("Novice");
  await expect(points).toHaveText(/^0\b/);
  await expect(specialty).toBeDisabled();
  await expect(
    panel.getByText("Spécialité verrouillée", { exact: true }),
  ).toBeVisible();

  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Se reposer", exact: true }).click();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^0\b/);

  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^1\b/);
  await resolveEncounter(page);
  await expect(points).toHaveText(/^1\b/);

  await sail(page);
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^2\b/);
  await sail(page, "Port-Écume");
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^2\b/);
  await expect(specialty).toBeDisabled();

  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^3\b/);
  await expect(specialty).toBeDisabled();
  await expect(specialty).toHaveAccessibleDescription(/événement en cours/i);
  await resolveEncounter(page);
  await expect(rank).toHaveText("Confirmé");
  await expect(specialty).toBeEnabled();

  await page.reload();
  await expect(rank).toHaveText("Confirmé");
  await expect(points).toHaveText(/^3\b/);
  await expect(specialty).toBeEnabled();
  await expect(specialty).toHaveAccessibleDescription(
    /3 h.*15 énergie.*\+5 savoir-faire.*\+4 réputation/i,
  );
  const energyBefore = await readStat(page, "Énergie");
  const skillBefore = await readStat(page, "Compétence");
  const reputationBefore = await readStat(page, "Réputation");
  const clockBefore = await readClock(page);

  await specialty.click();
  expect(await readStat(page, "Énergie")).toBe(energyBefore - 15);
  expect(await readStat(page, "Compétence")).toBe(skillBefore + 5);
  expect(await readStat(page, "Réputation")).toBe(reputationBefore + 4);
  expect(await readClock(page)).toBe(clockBefore + 3);
  await expect(points).toHaveText(/^3\b/);
  await expect(
    panel.getByRole("status", { name: "Suivi de carrière" }),
  ).toContainText("Relever le littoral");
  await openVoyage(page, "Journal");
  const journal = page.getByRole("list", { name: "Historique des événements" });
  await expect(
    journal.getByText("Relever le littoral", { exact: true }),
  ).toBeVisible();
});

test("le duelliste progresse à l’entraînement et conserve sa propre spécialité", async ({
  page,
}) => {
  await startVoyage(page, "Duelliste");
  await openVoyage(page, "Équipage", "Carrière");
  const panel = careerPanel(page);
  const points = description(panel, "Points de carrière");
  const specialty = panel.getByRole("button", {
    name: "Disputer une passe d’armes",
    exact: true,
  });
  await expect(points).toHaveText(/^0\b/);
  await expect(specialty).toBeDisabled();
  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Travailler", exact: true }).click();
  await resolveEncounter(page);
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^0\b/);
  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "S’entraîner", exact: true }).click();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(points).toHaveText(/^1\b/);
  await expect(specialty).toBeDisabled();
});
