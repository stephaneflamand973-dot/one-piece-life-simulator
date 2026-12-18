import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  chart,
  islandCard,
  jayaRoutes,
  reachJaya,
  readClock,
  readStat,
  recover,
  sailCoast,
  settleEncounter,
} from "./grand-line-journey";
import { openVoyage } from "./voyage-navigation";

const waterSeven = "Water Seven";
const brume = "Fruit de la Brume";
const observation = "Haki de l’observation";
const armement = "Haki de l’armement";

function powersPanel(page: Page) {
  return page.getByRole("region", { name: "Pouvoirs", exact: true });
}

function powerButton(panel: Locator, name: string) {
  return panel.getByRole("button", { name, exact: true });
}

async function openPowers(page: Page) {
  await openVoyage(page, "Équipage", "Pouvoirs");
  await expect(
    powersPanel(page).getByRole("heading", { name: "Pouvoirs", exact: true }),
  ).toBeFocused();
}

async function importSave(page: Page, save: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Sauvegardes", exact: true }).click();
  await page.getByLabel("Importer une sauvegarde").setInputFiles(save);
  await expect(
    page.getByRole("heading", { name: "Carnet de voyage" }),
  ).toBeVisible();
}

async function reachWaterSeven(page: Page, isMobile: boolean) {
  const savedVoyage = process.env.ONE_PIECE_POWER_PLAYTEST_SAVE;
  if (savedVoyage) {
    await importSave(page, savedVoyage);
    await openVoyage(page, "Carte");
    await expect(islandCard(page, waterSeven)).toContainText("Escale actuelle");
    return;
  }

  await reachJaya(page, isMobile);
  await openVoyage(page, "Escale");
  for (let shift = 0; shift < 2; shift += 1) {
    await page.getByRole("button", { name: "Travailler", exact: true }).click();
    await settleEncounter(page);
  }
  await recover(page);
  await openVoyage(page, "Carte");
  const investigation = jayaRoutes(page);
  await powerButton(investigation, "Observer les courants").click();
  await powerButton(investigation, "Croiser les témoignages").click();
  await recover(page);
  await openVoyage(page, "Carte");
  const sky = chart(page).getByRole("region", {
    name: "Routes célestes",
    exact: true,
  });
  await powerButton(sky, "Préparer la traversée céleste").click();
  const wait = powerButton(sky, "Attendre le prochain courant");
  if (await wait.isVisible()) await wait.click();
  await powerButton(sky, "Franchir le Knock-Up Stream").click();
  await powerButton(sky, "Relever la mer de nuages").click();
  await powerButton(sky, "Redescendre vers Jaya").click();
  await recover(page);
  await openVoyage(page, "Carte");
  const waterRoute = chart(page).getByRole("region", {
    name: "Route de Water Seven",
    exact: true,
  });
  await powerButton(waterRoute, "Relever le cap vers Water Seven").click();
  await sailCoast(page, waterSeven);
}

async function measuredControls(page: Page, buttons: Locator[]) {
  const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
  const crew = page.getByRole("navigation", { name: "Options d’équipage" });
  for (const button of buttons) {
    await expect(button).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => {
        const [target, nav, header] = await Promise.all([
          button.boundingBox(),
          dock.boundingBox(),
          crew.boundingBox(),
        ]);
        if (!target || !nav || !header) return false;
        return (
          target.width >= 44 &&
          target.height >= 44 &&
          target.y >= header.y + header.height &&
          target.y + target.height <= nav.y
        );
      })
      .toBe(true);
  }
}

test("choisit un fruit à Water Seven et utilise les deux formes de Haki en duel", async ({
  page,
  isMobile,
  browser,
}, testInfo) => {
  test.setTimeout(180_000);
  page.setDefaultTimeout(10_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  const activate = (item: Locator) =>
    isMobile ? item.tap() : item.press("Enter");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await reachWaterSeven(page, isMobile);
  await openVoyage(page, "Escale");
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await expect(work).toHaveAccessibleDescription(/22 énergie/);
  const shortcut = page.getByRole("link", {
    name: "Découvrir les Fruits du Démon",
    exact: true,
  });
  await activate(shortcut);
  await expect(
    powersPanel(page).getByRole("heading", { name: "Pouvoirs", exact: true }),
  ).toBeFocused();

  const powers = powersPanel(page);
  const fruits = powers.getByRole("region", { name: "Fruits du Démon" });
  const choose = powerButton(fruits, `Choisir le ${brume}`);
  const options = fruits.getByRole("button", { name: /^Choisir le Fruit/ });
  await expect(options).toHaveCount(3);
  const before = await readClock(page);
  await activate(choose);

  const prompt = fruits.getByRole("group", { name: `Manger le ${brume} ?` });
  const cancel = powerButton(prompt, "Annuler");
  const eat = powerButton(prompt, "Manger le fruit");
  await expect(cancel).toBeFocused();
  await expect(prompt).toContainText(/définitif/i);
  await expect(prompt).toContainText(/nager|nage/i);
  if (isMobile) {
    await measuredControls(page, [cancel, eat]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await page.screenshot({ path: testInfo.outputPath("fruit-confirmer.png") });
  }
  await page.keyboard.press("Escape");
  await expect(prompt).toHaveCount(0);
  await expect(choose).toBeFocused();
  await activate(choose);
  await activate(cancel);
  await expect(choose).toBeFocused();
  expect(await readClock(page)).toBe(before);

  await activate(choose);
  await activate(eat);
  const activeFruit = fruits.getByRole("heading", { name: brume, exact: true });
  await expect(activeFruit).toBeFocused();
  expect(await readClock(page)).toBe(before + 1);
  await expect(options).toHaveCount(0);
  await page.reload();
  await expect(activeFruit).toBeVisible();
  await expect(options).toHaveCount(0);
  await openVoyage(page, "Escale");
  if ((await readStat(page, "Énergie")) < 18) await recover(page);
  await expect(work).toHaveAccessibleDescription(/18 énergie/);
  const beforeWork = await readStat(page, "Énergie");
  await activate(work);
  expect(await readStat(page, "Énergie")).toBe(beforeWork - 18);
  await settleEncounter(page);

  // Commencer la première séance assez tôt pour vérifier la limite du jour.
  for (let count = 0; count < 2; count++) {
    if (
      (await readStat(page, "Énergie")) >= 14 &&
      (await readClock(page)) % 24 <= 20
    )
      break;
    await recover(page);
  }
  await openPowers(page);
  const haki = powers.getByRole("region", { name: "Haki", exact: true });
  const firstLesson = powerButton(haki, `Éveiller le ${observation}`);
  const secondLesson = powerButton(haki, `Apprendre le ${armement}`);
  await expect(firstLesson).toHaveAccessibleDescription(/3 h.*14 énergie/);
  const beforeHaki = await readClock(page);
  const energyBeforeHaki = await readStat(page, "Énergie");
  await activate(firstLesson);
  expect(await readClock(page)).toBe(beforeHaki + 3);
  expect(await readStat(page, "Énergie")).toBe(energyBeforeHaki - 14);
  await expect(
    haki.getByRole("heading", { name: observation, exact: true }),
  ).toBeFocused();
  await expect(secondLesson).toBeDisabled();
  await expect(secondLesson).toHaveAccessibleDescription(
    /Reprenez l’entraînement un autre jour/,
  );
  await page.reload();
  await expect(secondLesson).toBeDisabled();

  const trainingDay = Math.floor(beforeHaki / 24);
  await activate(haki.getByRole("link", { name: "Se reposer", exact: true }));
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  await expect(rest).toBeFocused();
  await page.reload();
  await expect(rest).toBeFocused();
  for (let count = 0; count < 4; count += 1) {
    if (Math.floor((await readClock(page)) / 24) > trainingDay) break;
    await activate(rest);
  }
  await activate(page.getByRole("link", { name: "Retour aux pouvoirs" }));
  await expect(
    haki.getByRole("heading", { name: "Haki", exact: true }),
  ).toBeFocused();
  await expect(secondLesson).toBeEnabled();
  const energyBeforeSecond = await readStat(page, "Énergie");
  await activate(secondLesson);
  expect(await readStat(page, "Énergie")).toBe(energyBeforeSecond - 14);
  await expect(
    haki.getByRole("heading", { name: armement, exact: true }),
  ).toBeFocused();
  if (isMobile) {
    await page.screenshot({ path: testInfo.outputPath("haki-appris.png") });
  }
  await page.reload();
  await expect(
    haki.getByRole("heading", { name: armement, exact: true }),
  ).toBeVisible();

  const practice = haki.getByRole("link", { name: "Pratiquer en duel" });
  await activate(practice);
  const duel = page.getByRole("region", { name: "Duel d’entraînement" });
  await activate(powerButton(duel, "Commencer le duel"));
  const feint = powerButton(duel, "Tenter une feinte");
  const guard = powerButton(duel, "Garder la garde");
  await expect(feint).toHaveAccessibleDescription(/1 h.*5 énergie/);
  await expect(guard).toHaveAccessibleDescription(/1 h.*3 énergie/);
  const energyBeforeDuel = await readStat(page, "Énergie");
  await activate(feint);
  expect(await readStat(page, "Énergie")).toBe(energyBeforeDuel - 5);
  await page.reload();
  await expect(guard).toHaveAccessibleDescription(/1 h.*3 énergie/);
  await activate(guard);
  expect(await readStat(page, "Énergie")).toBe(energyBeforeDuel - 8);
  await activate(powerButton(duel, "Se retirer"));

  const save = page.getByRole("button", {
    name: "Sauvegardes de la partie",
    exact: true,
  });
  if (await save.isVisible()) await activate(save);
  else
    await activate(
      page.getByRole("button", { name: "Sauvegardes", exact: true }),
    );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    activate(page.getByRole("button", { name: "Exporter la sauvegarde" })),
  ]);
  const file = testInfo.outputPath("pouvoirs-water-seven.json");
  await download.saveAs(file);
  const reimported = await browser.newPage({
    baseURL: testInfo.project.use.baseURL,
  });
  try {
    await importSave(reimported, file);
    await openPowers(reimported);
    await expect(powersPanel(reimported)).toContainText(brume);
    await expect(powersPanel(reimported)).toContainText(armement);
  } finally {
    await reimported.close();
  }
  expect(errors).toEqual([]);
});
