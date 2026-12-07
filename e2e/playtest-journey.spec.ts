import { expect, test } from "@playwright/test";

test("en Survie, travaille et se repose pour reprendre la mer", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("atlas-52");
  for (const setting of ["Rude", "Survie", "Rapide"]) {
    await page.getByText(setting, { exact: true }).click();
  }
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page.getByLabel("Nom", { exact: true }).fill("Tess la Vigie");
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  const journal = page.getByRole("region", { name: "Journal de bord" });
  const map = page.getByRole("complementary", { name: "Carte des îles" });
  const destination = map
    .getByRole("button", { name: /^Naviguer vers / })
    .first();
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });

  async function sail() {
    const name = await destination.getAttribute("aria-label");
    if (!name) throw new Error("Destination sans nom accessible.");
    const port = name.slice("Naviguer vers ".length);
    await destination.click();
    await expect(
      journal.getByText(`Traversée vers ${port}`, { exact: true }).first(),
    ).toBeVisible();
    if (await encounter.isVisible())
      await encounter.getByRole("button").last().click();
  }

  await sail();
  await sail();
  await expect(destination).toBeDisabled();
  await expect(map.getByText(/Pièces insuffisantes/).first()).toBeVisible();

  await work.click();
  await expect(
    journal.getByText("Journée de travail", { exact: true }),
  ).toBeVisible();
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
  await expect(work).toBeDisabled();
  await rest.click();
  await expect(destination).toBeEnabled();

  const target = await destination.getAttribute("aria-label");
  await sail();
  const actual = map
    .getByRole("listitem")
    .filter({ hasText: "Escale actuelle" });
  const location = target?.slice("Naviguer vers ".length) ?? "";
  await expect(
    actual.getByRole("heading", { name: location, exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    actual.getByRole("heading", { name: location, exact: true }),
  ).toBeVisible();
});

test("compare les effets annoncés puis le bilan d’un repos", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  const work = page.getByRole("button", { name: "Travailler", exact: true });
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const explore = page.getByRole("button", { name: "Explorer", exact: true });
  await expect(work).toContainText(/\+\d+ à \+\d+ pièces/);
  await expect(work).toContainText(/\d+.*% de chance d’événement/);
  await expect(explore).toContainText("Événement garanti");
  await expect(rest).toContainText("+17 énergie");

  await rest.click();
  const activities = page.getByRole("region", { name: "Activités" });
  await expect(activities.getByText(/Bilan.*\+17 énergie/)).toBeVisible();
  await expect(rest).not.toContainText("+17 énergie");
});
