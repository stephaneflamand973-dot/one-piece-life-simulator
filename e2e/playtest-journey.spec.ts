import { expect, test } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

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
    await openVoyage(page, "Carte");
    const name = await destination.getAttribute("aria-label");
    if (!name) throw new Error("Destination sans nom accessible.");
    const port = name.slice("Naviguer vers ".length);
    await destination.click();
    if (await encounter.isVisible())
      await encounter.getByRole("button").last().click();
    await openVoyage(page, "Journal");
    await expect(
      journal.getByText(`Traversée vers ${port}`, { exact: true }).first(),
    ).toBeVisible();
    await openVoyage(page, "Carte");
  }

  await page
    .getByRole("link", { name: "Choisir une première escale", exact: true })
    .click();
  await expect(
    map.getByRole("heading", { name: "Départs directs", exact: true }),
  ).toBeFocused();
  await sail();
  await sail();
  await expect(destination).toBeDisabled();
  await expect(map.getByText(/Pièces insuffisantes/).first()).toBeVisible();

  await map.getByRole("link", { name: "Travailler", exact: true }).click();
  await expect(work).toBeFocused();
  await work.click();
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
  await page
    .getByRole("link", { name: "Retour aux départs", exact: true })
    .click();
  await openVoyage(page, "Journal");
  await expect(
    journal.getByText("Journée de travail", { exact: true }),
  ).toBeVisible();
  await openVoyage(page, "Carte");
  await map.getByRole("link", { name: "Se reposer", exact: true }).click();
  await expect(rest).toBeFocused();
  await expect(work).toBeDisabled();
  await rest.click();
  await page
    .getByRole("link", { name: "Retour aux départs", exact: true })
    .click();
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

test("retrouve la carte et les services du port au clavier ou au toucher", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  const navigation = page.getByRole("navigation", {
    name: "Navigation du carnet",
  });
  const chart = page.getByRole("heading", {
    name: "Carte des îles",
    exact: true,
  });
  const activities = page.getByRole("heading", {
    name: "Activités",
    exact: true,
  });
  const narrowLinks = await navigation.getByRole("link").evaluateAll((links) =>
    links
      .filter((link) => {
        const { width, height } = link.getBoundingClientRect();
        return width < 44 || height < 44 || link.scrollWidth > link.clientWidth;
      })
      .map((link) => link.textContent?.trim()),
  );
  expect(narrowLinks).toEqual([]);
  const mapLink = navigation.getByRole("link", { name: "Carte", exact: true });
  const stopLink = navigation.getByRole("link", {
    name: "Escale",
    exact: true,
  });
  const portLink = navigation.getByRole("link", { name: "Port", exact: true });
  await expect(stopLink).toHaveAttribute("aria-current", "page");
  await expect(chart).toBeHidden();

  if (isMobile) await mapLink.tap();
  else await mapLink.press("Enter");
  await expect(chart).toBeFocused();
  await expect(chart).toBeInViewport();
  await expect(mapLink).toBeInViewport();
  await expect(mapLink).toHaveAttribute("aria-current", "page");
  await expect(activities).toBeHidden();
  const quickStats = navigation.getByRole("group", {
    name: "Ressources et heure",
  });
  await expect(quickStats).toBeInViewport();
  await expect(quickStats).toContainText(
    /Santé \d+.*Énergie \d+.*Pièces \d+.*Heure \d+ h/,
  );
  if (isMobile) {
    const navigationBounds = await navigation.boundingBox();
    const chartBounds = await chart.boundingBox();
    expect(chartBounds!.y + chartBounds!.height).toBeLessThanOrEqual(
      navigationBounds!.y,
    );
    expect(navigationBounds!.y + navigationBounds!.height).toBeLessThanOrEqual(
      568,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }

  await portLink.click();
  const services = page.getByRole("navigation", { name: "Services du port" });
  const contacts = page.getByRole("heading", {
    name: "Contacts du port",
    exact: true,
  });
  const market = page.getByRole("heading", {
    name: "Marché du port",
    exact: true,
  });
  await expect(contacts).toBeVisible();
  await expect(chart).toBeHidden();
  await services.getByRole("link", { name: "Marché", exact: true }).click();
  await expect(market).toBeFocused();
  await expect(contacts).toBeHidden();
  await page.reload();
  await expect(portLink).toHaveAttribute("aria-current", "page");
  await expect(market).toBeVisible();
  await page.goBack();
  await expect(contacts).toBeVisible();
  await expect(market).toBeHidden();

  await stopLink.click();
  await expect(activities).toBeFocused();
  await expect(activities).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Travailler", exact: true }),
  ).toBeVisible();
});

test("distingue les îles visitées après deux traversées et un rechargement", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  await openVoyage(page, "Carte");
  const chart = page.getByRole("complementary", { name: "Carte des îles" });
  const first = chart.getByRole("button", { name: /^Naviguer vers / }).first();
  const destination = (await first.getAttribute("aria-label"))?.slice(
    "Naviguer vers ".length,
  );
  expect(destination).toBeTruthy();
  await expect(
    chart.getByText("1 île découverte sur 5", { exact: true }),
  ).toBeVisible();

  await first.click();
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  if (await encounter.isVisible())
    await encounter.getByRole("button").last().click();
  await chart
    .getByRole("button", { name: "Naviguer vers Port-Écume", exact: true })
    .click();
  await page.reload();

  await expect(
    chart.getByText("2 îles découvertes sur 5", { exact: true }),
  ).toBeVisible();
  const visited = chart.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: destination, exact: true }),
  });
  await expect(
    visited.getByText("Déjà visitée", { exact: true }),
  ).toBeVisible();
  await expect(chart.getByText("Déjà visitée", { exact: true })).toHaveCount(1);
});

test("enchaîne les explorations sans rejouer la même rencontre deux fois de suite", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  const explore = page.getByRole("button", { name: "Explorer", exact: true });
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  const seen: string[] = [];
  for (let turn = 0; turn < 9; turn += 1) {
    if (await explore.isDisabled()) await rest.click();
    await explore.click();
    await expect(encounter).toBeVisible();
    const title = await encounter.getByRole("heading").innerText();
    expect(title).not.toBe(seen.at(-1));
    seen.push(title);
    await encounter.getByRole("button").last().click();
    if (turn === 3) await page.reload();
  }
  expect(new Set(seen).size).toBeGreaterThan(1);
});

test("choisit une rencontre en comparant coût et bénéfices", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();
  const explore = page.getByRole("button", { name: "Explorer", exact: true });
  await explore.click();

  const card = page.locator(".voyage-action-card").filter({ has: explore });
  const encounter = card.getByRole("region", { name: "Les feux du solstice" });
  await expect(encounter).toBeFocused();
  await page.reload();
  await expect(encounter).toBeFocused();
  const kitchen = encounter.getByRole("button", {
    name: "Prêter main-forte en cuisine",
    exact: true,
  });
  const music = encounter.getByRole("button", {
    name: "Rejoindre les musiciens",
    exact: true,
  });
  await expect(kitchen).toHaveAccessibleDescription(
    /-7 énergie.*\+11 moral.*\+7 réputation/,
  );
  await expect(music).toHaveAccessibleDescription(/\+8 moral.*\+3 compétence/);
  await kitchen.click();
  await expect(card.locator(".voyage-turn-result")).toBeFocused();
  await expect(
    card.getByText(/Bilan.*−7 énergie.*\+11 moral.*\+7 réputation/),
  ).toBeVisible();
});

test("revient à une rencontre en gardant la carte et le focus", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await openVoyage(page, "Carte");

  await page
    .getByRole("link", { name: "Retour à la rencontre", exact: true })
    .click();
  await expect(page).toHaveURL(/#voyage-chart-title$/);
  await expect(
    page.getByRole("heading", { name: "Les feux du solstice" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Rejoindre les musiciens" }).click();
  await expect(page.locator(".voyage-turn-result")).toBeFocused();

  await page.reload();
  await expect(
    page.getByRole("complementary", { name: "Carte des îles" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Navigation du carnet" })
      .getByRole("link", { name: "Carte", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});
