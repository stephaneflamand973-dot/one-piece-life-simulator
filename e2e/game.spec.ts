import { readFile } from "node:fs/promises";
import {
  expect,
  test,
  type Browser,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const fields = [
  "Nom",
  "Âge",
  "Pronoms",
  "Origine",
  "Carrière",
  "Tempérament",
  "Ambition",
  "Apparence",
] as const;

const navigatorName = "Naya des Dunes";
const worldSeed = "atlas-52";

const field = (page: Page, name: (typeof fields)[number]) =>
  page.getByLabel(name, { exact: true });

async function enterCharacterCreation(page: Page, fasterSurvival = false) {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill(worldSeed);
  if (fasterSurvival) {
    for (const option of ["Rude", "Survie", "Rapide"]) {
      await page.getByText(option, { exact: true }).click();
      await expect(
        page.getByRole("radio", { name: new RegExp(`^${option}`) }),
      ).toBeChecked();
    }
  }
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await expect(field(page, "Nom")).toBeVisible();
}

async function readCharacter(page: Page) {
  return Promise.all(fields.map((name) => field(page, name).inputValue()));
}

async function setSail(
  page: Page,
  fasterSurvival = false,
  name = navigatorName,
) {
  await enterCharacterCreation(page, fasterSurvival);
  const nameInput = field(page, "Nom");
  await nameInput.fill(name);
  const enteredName = await nameInput.inputValue();
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Carnet de voyage" }),
  ).toBeVisible();
  return enteredName;
}

async function tryCreationModes(page: Page) {
  await page.getByText("Archétype", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Archétype/ })).toBeChecked();
  await page
    .getByLabel("Profil de départ")
    .selectOption({ label: "Mécanicien des récifs" });
  await expect(field(page, "Carrière")).toHaveValue("Mécanicien");
  await page.getByText("Aléatoire", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Aléatoire/ })).toBeChecked();
  await expect(field(page, "Carrière")).not.toHaveValue("Mécanicien");
  await page.getByText("Sur mesure", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Sur mesure/ })).toBeChecked();
}

async function expectViewportWidth(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
}

function newPlayerPage(browser: Browser, testInfo: TestInfo) {
  const {
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    userAgent,
    deviceScaleFactor,
  } = testInfo.project.use;
  return browser.newPage({
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    userAgent,
    deviceScaleFactor,
  });
}

test("personnalise le personnage, limite un tirage à un champ et reproduit le tirage verrouillé", async ({
  page,
  browser,
}, testInfo) => {
  await enterCharacterCreation(page);
  await expectViewportWidth(page);
  await tryCreationModes(page);

  const before = await readCharacter(page);
  await page.getByRole("button", { name: "Tirer Âge", exact: true }).click();
  const after = await readCharacter(page);
  expect(after[1]).not.toBe(before[1]);
  expect(after.filter((_, index) => index !== 1)).toEqual(
    before.filter((_, index) => index !== 1),
  );

  async function totalWithLockedName(creation: Page) {
    await field(creation, "Nom").fill(navigatorName);
    await creation
      .getByRole("button", { name: "Verrouiller Nom", exact: true })
      .click();
    await expect(
      creation.getByRole("button", { name: "Déverrouiller Nom", exact: true }),
    ).toBeVisible();
    await creation
      .getByRole("button", { name: "Tout tirer", exact: true })
      .click();
    await expect(field(creation, "Nom")).toHaveValue(navigatorName);
    return readCharacter(creation);
  }

  const generated = await totalWithLockedName(page);
  const replay = await newPlayerPage(browser, testInfo);
  await enterCharacterCreation(replay);
  await tryCreationModes(replay);
  await replay.getByRole("button", { name: "Tirer Âge", exact: true }).click();
  expect(await totalWithLockedName(replay)).toEqual(generated);
  await replay.close();
});

test("joue une activité puis recharge et importe sa progression", async ({
  page,
  browser,
}, testInfo) => {
  const longName = "Naya".repeat(18);
  const enteredName = await setSail(page, true, longName);
  expect(enteredName.length).toBeGreaterThanOrEqual(64);

  const voyage = page.getByRole("heading", { name: "Carnet de voyage" });
  const energyReadout = (target: Page) =>
    target
      .locator("dt")
      .filter({ hasText: /^Énergie$/ })
      .locator("xpath=following-sibling::dd[1]");
  const energy = energyReadout(page);
  const clock = page.locator(".voyage-clock");
  const journal = page.getByRole("region", { name: "Journal de bord" });
  await expect(voyage).toBeVisible();
  await expect(page.getByText("Jour 1", { exact: true })).toBeVisible();
  await expectViewportWidth(page);
  await expect(energy).toContainText(/\d+/);
  const startingEnergy = await energy.innerText();
  const startingTime = await clock.innerText();
  await page.getByRole("button", { name: "Travailler", exact: true }).click();
  await expect(energy).not.toHaveText(startingEnergy);
  await expect(clock).not.toHaveText(startingTime);
  await expect(clock).toContainText("14 h");
  await openVoyage(page, "Journal");
  await expect(
    journal.getByText("Journée de travail", { exact: true }),
  ).toBeVisible();
  const afterWork = await energy.innerText();

  await page.reload();
  await expect(voyage).toBeVisible();
  await expect(energy).toHaveText(afterWork);

  const saves = page.getByRole("button", { name: "Sauvegardes", exact: true });
  await saves.click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter la sauvegarde" }).click();
  const download = await downloadPromise;
  const savePath = testInfo.outputPath("progression.json");
  await download.saveAs(savePath);
  expect(JSON.parse(await readFile(savePath, "utf8"))).toMatchObject({
    version: 1,
    state: {
      character: { name: enteredName },
      world: {
        seed: worldSeed,
        climate: "harsh",
        difficulty: "survival",
        pace: "fast",
      },
    },
  });

  const resumed = await newPlayerPage(browser, testInfo);
  try {
    await resumed.goto("/");
    await expect(resumed.getByLabel("Graine du monde")).toBeVisible();
    await resumed
      .getByRole("button", { name: "Sauvegardes", exact: true })
      .click();
    const importInput = resumed.getByLabel("Importer une sauvegarde");
    await importInput.setInputFiles({
      name: "incompatible.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ version: 999, state: {} })),
    });
    await expect(
      resumed.getByText(/version de sauvegarde est incompatible/i),
    ).toBeVisible();
    await importInput.setInputFiles(savePath);
    await expect(
      resumed.getByRole("heading", { name: "Carnet de voyage" }),
    ).toBeVisible();
    await expect(energyReadout(resumed)).toHaveText(afterWork);
  } finally {
    await resumed.close();
  }
});

test("résout un événement avant de pouvoir changer d’île", async ({ page }) => {
  await setSail(page);
  await openVoyage(page, "Carte");
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  const destination = map
    .getByRole("button", { name: /^Naviguer vers / })
    .first();
  const destinationName = (
    await destination.getAttribute("aria-label")
  )?.replace("Naviguer vers ", "");
  expect(destinationName).toBeTruthy();

  await openVoyage(page, "Escale");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  await expect(encounter).toBeVisible();
  await openVoyage(page, "Carte");
  await expect(destination).toBeDisabled();
  const eventTitle = await encounter.getByRole("heading").innerText();
  await encounter.getByRole("button").first().click();
  await expect(encounter).toBeHidden();

  const journal = page.getByRole("region", { name: "Journal de bord" });
  await openVoyage(page, "Journal");
  await expect(journal.getByText(eventTitle, { exact: true })).toBeVisible();
  await openVoyage(page, "Carte");
  await expect(destination).toBeEnabled();
  await destination.click();
  const newPort = map.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: destinationName, exact: true }),
  });
  await expect(newPort.getByText("Escale actuelle")).toBeVisible();
  await openVoyage(page, "Journal");
  await expect(
    journal.getByText(`Traversée vers ${destinationName}`, { exact: true }),
  ).toBeVisible();
});
