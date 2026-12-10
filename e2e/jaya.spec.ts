import { expect, test } from "@playwright/test";
import {
  deliver,
  islandCard,
  jaya,
  jayaRoutes,
  nanohana,
  reachJaya,
  recover,
  readClock,
  readStat,
  sailCoast,
  settleEncounter,
  takeFreight,
} from "./grand-line-journey";
import { openVoyage } from "./voyage-navigation";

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
  await reachJaya(page, isMobile);
  const routes = jayaRoutes(page);
  const jayaCard = islandCard(page, jaya);

  const work = page.getByRole("button", { name: "Travailler", exact: true });
  await openVoyage(page, "Escale");
  await work.click();
  await settleEncounter(page);
  await work.click();
  await settleEncounter(page);
  expect(await readStat(page, "Moral")).toBeLessThanOrEqual(96);

  await openVoyage(page, "Carte");
  const clues = routes.getByRole("list", { name: "Indices de Jaya" });
  const dossier = routes.getByRole("heading", { name: "Dossier complet" });
  await expect(clues).toContainText("Courants à observer");
  await expect(clues).toContainText("Témoignages à recueillir");
  const orderedClues = isMobile ? [witnesses, currents] : [currents, witnesses];
  for (const [index, clue] of orderedClues.entries()) {
    const action = routes.getByRole("button", {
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
  await expect(routes).toContainText(/Knock-Up Stream/i);
  await takeFreight(page, nanohana);
  await sailCoast(page, nanohana);
  await deliver(page, 3);
  await recover(page);
  await openVoyage(page, "Carte");
  await expect(jayaCard).toContainText("Déjà visitée");
  await expect(
    jayaCard.getByRole("button", { name: "Naviguer vers Jaya", exact: true }),
  ).toBeEnabled();
});
