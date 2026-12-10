import { expect, test, type Locator, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const moveEnergy = new Map([
  ["Prendre l’initiative", 10],
  ["Garder la garde", 6],
  ["Tenter une feinte", 8],
]);

async function startDuelliste(page: Page) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("Quai-271");
  await page.getByRole("button", { name: "Personnage", exact: true }).click();
  await page.getByLabel("Carrière", { exact: true }).fill("Duelliste");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
}

function duelPanel(page: Page) {
  return page.getByRole("region", { name: "Duel d’entraînement", exact: true });
}

function duelStart(panel: Locator) {
  return panel.getByRole("button", {
    name: "Commencer le duel",
    exact: true,
  });
}

function termValue(scope: Locator, term: string) {
  return scope
    .locator("dt")
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator("xpath=following-sibling::dd[1]");
}

function practice(page: Page) {
  return termValue(
    page.getByRole("region", { name: "Progression de carrière", exact: true }),
    "Points de carrière",
  );
}

function stat(page: Page, name: string) {
  return termValue(
    page.locator("dl[aria-label='Statistiques du personnage']"),
    name,
  ).locator("strong");
}

async function readStat(page: Page, name: string) {
  return Number((await stat(page, name).innerText()).replace(/\s/g, ""));
}

function journal(page: Page) {
  return page.getByRole("list", { name: "Historique des événements" });
}

test("reprend un duel en cours et termine la troisième manche avec un point de pratique", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await startDuelliste(page);
  const panel = duelPanel(page);
  const start = duelStart(panel);
  const clock = page.locator(".voyage-clock");
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const coastal = page.getByRole("button", { name: /^Naviguer vers / }).first();
  const score = panel.locator("dl[aria-label='Score du duel'] dd");
  const firstEnergy = await readStat(page, "Énergie");
  const firstHealth = await readStat(page, "Santé");
  const firstSkill = await readStat(page, "Compétence");
  const firstReputation = await readStat(page, "Réputation");

  await expect(clock).toHaveText(/Jour 1\s*08 h/);
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^0\b/);
  await openVoyage(page, "Équipage", "Duel");
  if (isMobile) await start.tap();
  else await start.press("Enter");
  await expect(clock).toHaveText(/Jour 1\s*09 h/);
  await expect(stat(page, "Énergie")).toHaveText(String(firstEnergy));
  let energy = firstEnergy;
  for (let round = 1; round <= 3; round += 1) {
    const roundTitle = panel.getByRole("heading", {
      name: `Manche ${round} sur 3`,
      exact: true,
    });
    await expect(roundTitle).toBeFocused();
    if (round <= 2) {
      await openVoyage(page, "Escale");
      await expect(rest).toBeDisabled();
      await openVoyage(page, "Carte");
      await expect(coastal).toBeDisabled();
      await openVoyage(page, "Équipage", "Duel");
    }
    await expect(score).toHaveText([String(round - 1), "0"]);
    const move = panel.getByRole("button").filter({
      hasText: "Vous marquez 1 point",
    });
    await expect(move).toHaveCount(1);
    const label = (await move.innerText()).split("\n")[0].trim();
    const cost = moveEnergy.get(label);
    if (cost === undefined)
      throw new Error(`Action de duel illisible : ${label}`);
    await expect(move).toHaveAccessibleName(label);
    await expect(move).toHaveAccessibleDescription(/Vous marquez 1 point/);
    await expect(move).toHaveAccessibleDescription(
      new RegExp(`1\\s*h.*${cost}\\s*énergie`),
    );
    if (round === 1 && isMobile) {
      expect((await move.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(320);
    }
    if (isMobile) await move.tap();
    else await move.press("Enter");
    energy -= cost;
    await expect(stat(page, "Énergie")).toHaveText(String(energy));
    if (round === 1) {
      await openVoyage(page, "Équipage", "Carrière");
      await expect(practice(page)).toHaveText(/^0\b/);
      await openVoyage(page, "Équipage", "Duel");
      await page.reload();
      await expect(clock).toHaveText(/Jour 1\s*10 h/);
      await expect(stat(page, "Énergie")).toHaveText(String(energy));
    }
  }

  await expect(clock).toHaveText(/Jour 1\s*12 h/);
  await expect(stat(page, "Santé")).toHaveText(String(firstHealth));
  await expect(stat(page, "Compétence")).toHaveText(String(firstSkill + 5));
  await expect(stat(page, "Réputation")).toHaveText(
    String(firstReputation + 5),
  );
  await expect(
    panel.getByRole("group", { name: "Duel remporté", exact: true }),
  ).toBeFocused();
  await expect(start).toBeDisabled();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^1\b/);
  await openVoyage(page, "Escale");
  await expect(rest).toBeEnabled();
  await openVoyage(page, "Carte");
  await expect(coastal).toBeEnabled();
  await openVoyage(page, "Journal");
  const result = journal(page).getByText("Duel remporté", { exact: true });
  await expect(result).toHaveCount(1);
  await page.reload();
  await expect(result).toHaveCount(1);
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^1\b/);
  await openVoyage(page, "Équipage", "Duel");
  await expect(start).toBeDisabled();
});

test("se retirer libère les activités et l’inscription rouvre le lendemain", async ({
  page,
}) => {
  await startDuelliste(page);
  const panel = duelPanel(page);
  const start = duelStart(panel);
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const energy = await readStat(page, "Énergie");
  const morale = await readStat(page, "Moral");
  await openVoyage(page, "Équipage", "Duel");
  await start.click();
  await panel
    .getByRole("button", { name: "Tenter une feinte", exact: true })
    .click();
  await panel.getByRole("button", { name: "Se retirer", exact: true }).click();

  await expect(page.locator(".voyage-clock")).toHaveText(/Jour 1\s*11 h/);
  await expect(stat(page, "Énergie")).toHaveText(String(energy - 8));
  await expect(stat(page, "Moral")).toHaveText(String(morale - 2));
  await expect(start).toBeDisabled();
  await openVoyage(page, "Équipage", "Carrière");
  await expect(practice(page)).toHaveText(/^0\b/);
  await openVoyage(page, "Journal");
  await expect(
    journal(page).getByText("Retrait du duel", { exact: true }),
  ).toHaveCount(1);
  await openVoyage(page, "Escale");
  await expect(rest).toBeEnabled();
  for (let action = 0; action < 3; action += 1) await rest.click();
  await expect(page.locator(".voyage-clock")).toHaveText(/Jour 2\s*05 h/);
  await openVoyage(page, "Équipage", "Duel");
  await expect(start).toBeEnabled();
});

test("place le retrait avant les choix indisponibles lorsque le joueur manque d’énergie", async ({
  page,
}) => {
  await startDuelliste(page);
  const train = page.getByRole("button", { name: "S’entraîner", exact: true });
  const encounter = page.locator(".voyage-encounter");
  for (let session = 0; session < 3; session += 1) {
    await train.click();
    if (await encounter.isVisible()) {
      await encounter.getByRole("button").last().click();
    }
  }

  const panel = duelPanel(page);
  await openVoyage(page, "Équipage", "Duel");
  await duelStart(panel).click();
  const initiative = panel.getByRole("button", {
    name: "Prendre l’initiative",
    exact: true,
  });
  await initiative.click();
  await initiative.click();
  await expect(stat(page, "Énergie")).toHaveText("3");
  await expect(panel.getByText(/énergie est trop basse/)).toBeVisible();
  await expect(panel.getByRole("button").first()).toHaveAccessibleName(
    "Se retirer",
  );
  await expect(initiative).toBeDisabled();
  await expect(initiative).not.toContainText(/marque|savoir-faire/);
  await panel.getByRole("button", { name: "Se retirer", exact: true }).click();
  await openVoyage(page, "Escale");
  await expect(
    page.getByRole("button", { name: "Se reposer", exact: true }),
  ).toBeEnabled();
});
