import { expect, test, type Page } from "@playwright/test";

const nextStage = (page: Page) =>
  page.getByRole("button", { name: "Suivant", exact: true });
const characterName = (page: Page) => page.getByLabel("Nom", { exact: true });

test("déplace le focus au titre de l’étape puis aux options de création", async ({
  page,
}) => {
  await page.goto("/");
  await nextStage(page).focus();
  await page.keyboard.press("Enter");

  const creation = page.getByRole("heading", {
    name: "Création du personnage",
    exact: true,
  });
  await expect(creation).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: /^Sur mesure/ })).toBeFocused();

  for (const name of ["Tirer Nom", "Verrouiller Nom"]) {
    const box = await page
      .getByRole("button", { name, exact: true })
      .boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});

test("retrouve le brouillon de sa première création après rechargement", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("Marée verte");
  await nextStage(page).click();
  await characterName(page).fill("Mira des Dunes");
  await page
    .getByRole("button", { name: "Verrouiller Nom", exact: true })
    .click();

  await page.reload();
  await expect(characterName(page)).toHaveValue("Mira des Dunes");
  await expect(
    page.getByRole("button", { name: "Déverrouiller Nom", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Tirer Nom", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Le monde", exact: true }).click();
  await expect(page.getByLabel("Graine du monde")).toHaveValue("Marée verte");
});

test("reprend une partie existante puis revient au brouillon de sa nouvelle création", async ({
  page,
}) => {
  await page.goto("/");
  await nextStage(page).click();
  await characterName(page).fill("Capitaine Sol");
  await nextStage(page).click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Carnet de voyage" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Nouvelle partie", exact: true })
    .click();
  await nextStage(page).click();
  await characterName(page).fill("À garder");
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  const voyage = page.getByRole("region", { name: "Carnet de voyage" });
  await expect(voyage.getByText(/^Capitaine Sol · /)).toBeVisible();

  const resumeCreation = page.getByRole("button", {
    name: "Reprendre la création",
    exact: true,
  });
  await expect(resumeCreation).toBeVisible();
  await page.reload();
  await expect(voyage).toBeVisible();
  await resumeCreation.click();
  await expect(characterName(page)).toHaveValue("À garder");
});

test("retrouve le monde après Retour et peut effacer le brouillon", async ({
  page,
}) => {
  await page.goto("/");
  await nextStage(page).click();
  await characterName(page).fill("Oona Rochers");
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Configuration du monde", exact: true }),
  ).toBeVisible();

  const discard = page.getByRole("button", {
    name: "Effacer le brouillon",
    exact: true,
  });
  page.once("dialog", (dialog) => dialog.dismiss());
  await discard.click();
  await nextStage(page).click();
  await expect(characterName(page)).toHaveValue("Oona Rochers");
  await page.getByRole("button", { name: "Retour", exact: true }).click();

  page.once("dialog", (dialog) => dialog.accept());
  await discard.click();
  await expect(discard).toBeHidden();
  await page.reload();
  await nextStage(page).click();
  await expect(characterName(page)).toHaveValue("Namiya Vale");
});

test("compare les carrières avant de choisir son départ", async ({ page }) => {
  await page.goto("/");
  await nextStage(page).click();
  const career = page.getByLabel("Carrière", { exact: true });
  await expect(career).toHaveAccessibleDescription(/moins d’énergie en mer/);
  await career.fill("Marchand");
  await expect(career).toHaveAccessibleDescription(/gagne un meilleur salaire/);

  await nextStage(page).click();
  await expect(page.getByText(/gagne un meilleur salaire/)).toBeVisible();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Travailler", exact: true }),
  ).toContainText("+27 à +38 pièces");
});

test("annonce le carnet au clavier après le départ et le retour à la partie", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .focus();
  await page.keyboard.press("Enter");

  const voyage = page.getByRole("heading", { name: "Carnet de voyage" });
  await expect(voyage).toBeFocused();
  await page
    .getByRole("button", { name: "Nouvelle partie", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "L’appel du large." }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await expect(voyage).toBeFocused();
});
