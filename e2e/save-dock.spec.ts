import { readFile } from "node:fs/promises";
import { expect, test, type Locator } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

test("exporte sa partie et reprend la vente depuis le même écran", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("AUBE-271");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await openVoyage(page, "Port", "Marché");

  const market = page.getByRole("region", {
    name: "Marché du port",
    exact: true,
  });
  const quantity = market.getByRole("spinbutton", { name: "Quantité" });
  const buy = market.getByRole("button", { name: "Acheter", exact: true });
  const sell = market.getByRole("button", { name: "Vendre", exact: true });
  const marketOutcome = market.getByRole("status", { name: "Suivi du marché" });
  const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
  const shortcut = dock.getByRole("button", {
    name: "Sauvegardes de la partie",
    exact: true,
  });

  async function activate(control: Locator) {
    if (isMobile) await control.tap();
    else await control.press("Enter");
  }

  await market
    .getByRole("combobox", { name: "Marchandise" })
    .selectOption({ label: "Sel fumé" });
  await quantity.fill("3");
  await activate(buy);
  await expect(marketOutcome).toContainText("Achat au marché");
  await expect(sell).toBeEnabled();
  await expect(shortcut).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const bounds = await shortcut.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  const readPosition = () =>
    page.evaluate(() => ({ hash: window.location.hash, y: window.scrollY }));
  const position = await readPosition();
  expect(position.hash).toBe("#voyage-market-title");
  expect(position.y).toBeGreaterThan(0);
  if (isMobile) await shortcut.tap();
  else await shortcut.click();

  const dialog = page.getByRole("dialog", { name: "Sauvegardes", exact: true });
  const close = dialog.getByRole("button", { name: "Fermer", exact: true });
  const exportSave = dialog.getByRole("button", {
    name: "Exporter la sauvegarde",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    activate(exportSave),
  ]);
  expect(download.suggestedFilename()).toBe("life-simulator-sauvegarde.json");
  expect(
    JSON.parse(await readFile(await download.path(), "utf8")),
  ).toMatchObject({
    version: 1,
    state: { world: { seed: "AUBE-271" }, marketCargo: { salt: 3 } },
  });

  await activate(close);
  await expect(dialog).toBeHidden();
  await expect(shortcut).toBeFocused();
  await expect.poll(readPosition).toEqual(position);
  await expect(quantity).toHaveValue("3");
  await expect(sell).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const [sellBounds, dockBounds] = await Promise.all([
      sell.boundingBox(),
      dock.boundingBox(),
    ]);
    if (!sellBounds || !dockBounds)
      throw new Error("Commande de vente ou navigation hors écran.");
    expect(sellBounds.y + sellBounds.height).toBeLessThanOrEqual(dockBounds.y);
  }
  await activate(sell);
  await expect(marketOutcome).toContainText("Vente au marché");
  await expect(sell).toBeDisabled();
});
