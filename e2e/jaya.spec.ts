import { expect, test } from "@playwright/test";
import {
  alubarna,
  caravan,
  chart,
  deliver,
  islandCard,
  nanohana,
  offer,
  reachDrum,
  readClock,
  readStat,
  rest,
  sailCoast,
  settleEncounter,
} from "./grand-line-journey";

const jaya = "Jaya";
const currents = {
  label: "Observer les courants",
  acquired: "Courants relevés",
  time: 3,
  energy: 12,
  coins: 0,
  skill: "Compétence",
};
const witnesses = {
  label: "Croiser les témoignages",
  acquired: "Témoignages recoupés",
  time: 2,
  energy: 6,
  coins: 6,
  skill: "Réputation",
};

test("relie Nanohana à Jaya, livre un fret et complète l’enquête", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await reachDrum(page);

  const map = chart(page);
  const alabastaRoutes = map.getByRole("region", {
    name: "Routes d’Alabasta",
    exact: true,
  });
  const jayaRoutes = map.getByRole("region", {
    name: "Routes de Jaya",
    exact: true,
  });
  const jayaShortcut = map.getByRole("link", {
    name: "Routes de Jaya",
    exact: true,
  });
  const jayaCard = islandCard(page, jaya);
  const chartJaya = jayaRoutes.getByRole("button", {
    name: "Relever le cap vers Jaya",
    exact: true,
  });
  await expect(jayaShortcut).toHaveCount(0);
  await alabastaRoutes
    .getByRole("button", { name: /Relever.*Nanohana/ })
    .click();
  await rest(page).click();
  await offer(page, nanohana).click();
  await sailCoast(page, nanohana);
  await deliver(page, 2);
  await alabastaRoutes
    .getByRole("button", { name: "Préparer les relais", exact: true })
    .click();
  await expect(jayaShortcut).toHaveCount(0);
  await rest(page).click();
  await caravan(page, alubarna).click();
  await expect(islandCard(page, alubarna)).toContainText("Escale actuelle");
  await expect(alabastaRoutes).toContainText(
    "De retour à Nanohana, vous pourrez relever le cap vers Jaya.",
  );
  await expect(jayaShortcut).toHaveCount(0);
  await rest(page).click();
  await caravan(page, nanohana).click();
  await expect(islandCard(page, nanohana)).toContainText("Escale actuelle");
  await rest(page).click();

  await expect(jayaCard).toHaveCount(0);
  if (isMobile) await jayaShortcut.tap();
  else await jayaShortcut.press("Enter");
  await expect(
    jayaRoutes.getByRole("heading", { name: "Routes de Jaya" }),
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
  await expect(offer(page, alubarna)).toHaveCount(0);
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await work.click();
  await settleEncounter(page);
  await work.click();
  await settleEncounter(page);
  expect(await readStat(page, "Moral")).toBeLessThanOrEqual(96);

  const clues = jayaRoutes.getByRole("list", { name: "Indices de Jaya" });
  const dossier = jayaRoutes.getByRole("heading", { name: "Dossier complet" });
  await expect(clues).toContainText("Courants à observer");
  await expect(clues).toContainText("Témoignages à recueillir");
  const orderedClues = isMobile ? [witnesses, currents] : [currents, witnesses];
  for (const [index, clue] of orderedClues.entries()) {
    const action = jayaRoutes.getByRole("button", {
      name: clue.label,
      exact: true,
    });
    const before = {
      clock: await readClock(page),
      energy: await readStat(page, "Énergie"),
      coins: await readStat(page, "Pièces"),
      skill: await readStat(page, clue.skill),
      morale: await readStat(page, "Moral"),
    };
    if (isMobile) {
      expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await action.tap();
    } else await action.press("Enter");
    expect(await readClock(page)).toBe(before.clock + clue.time);
    expect(await readStat(page, "Énergie")).toBe(before.energy - clue.energy);
    expect(await readStat(page, "Pièces")).toBe(before.coins - clue.coins);
    expect(await readStat(page, clue.skill)).toBe(
      Math.min(100, before.skill + 2),
    );
    expect(await readStat(page, "Moral")).toBe(
      Math.min(100, before.morale + 4 * index),
    );
    await expect(index === 0 ? clues : dossier).toBeFocused();
    await expect(page.locator(".voyage-encounter")).toHaveCount(0);
    await page.reload();
    await expect(jayaCard).toContainText("Escale actuelle");
    await expect(action).toHaveCount(0);
    await expect(clues).toContainText(clue.acquired);
  }
  await expect(dossier).toBeVisible();
  await expect(jayaRoutes).toContainText(/Knock-Up Stream/i);
  await offer(page, nanohana).click();
  await sailCoast(page, nanohana);
  await deliver(page, 3);
  await expect(jayaCard).toContainText("Déjà visitée");
  await rest(page).click();
  await expect(
    jayaCard.getByRole("button", { name: "Naviguer vers Jaya", exact: true }),
  ).toBeEnabled();
});
