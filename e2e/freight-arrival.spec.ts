import { expect, test, type Page } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

const destination = "Estive Bleue";

function contractsPanel(page: Page) {
  return page.getByRole("region", { name: "Contrats du port", exact: true });
}

function islandMap(page: Page) {
  return page.getByRole("complementary", { name: "Carte des îles" });
}

async function acceptFreight(page: Page, isMobile: boolean) {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.getByLabel("Graine du monde").fill("AUBE-271");
  await page.getByText("Rude", { exact: true }).click();
  await page.getByText("Survie", { exact: true }).click();
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prendre le large", exact: true })
    .click();
  await openVoyage(page, "Port", "Contrats");
  await contractsPanel(page)
    .getByRole("button", {
      name: `Accepter le contrat pour ${destination}`,
      exact: true,
    })
    .click();
}

async function followFreight(page: Page) {
  await openVoyage(page, "Escale");
  await page.getByRole("link", { name: /^Fret vers Estive Bleue/ }).click();
  await contractsPanel(page)
    .getByRole("link", {
      name: "Voir la destination sur la carte",
      exact: true,
    })
    .click();
}

async function sailOffshore(page: Page, island: string) {
  const card = islandMap(page)
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: island, exact: true }),
    });
  await card.getByText("Passage au large", { exact: true }).click();
  await card
    .getByRole("button", {
      name: `Prendre le large vers ${island}`,
      exact: true,
    })
    .click();
}

function currentStop(page: Page) {
  return islandMap(page).getByRole("list", {
    name: "Escale actuelle",
    exact: true,
  });
}

async function expectArrivalReady(page: Page, isMobile: boolean) {
  const stop = currentStop(page);
  const title = stop.getByRole("heading", { name: destination, exact: true });
  const freight = stop.getByRole("link", {
    name: "Remettre le fret",
    exact: true,
  });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport({ ratio: 1 });
  await expect(freight).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    const dock = page.getByRole("navigation", { name: "Navigation du carnet" });
    await expect
      .poll(
        async () => {
          const [linkBounds, dockBounds] = await Promise.all([
            freight.boundingBox(),
            dock.boundingBox(),
          ]);
          if (!linkBounds || !dockBounds) return null;
          return Math.floor(dockBounds.y - linkBounds.y - linkBounds.height);
        },
        {
          message:
            "Le dock laisse visible toute la zone tactile de remise du fret",
        },
      )
      .toBeGreaterThanOrEqual(0);
  }
  return freight;
}

async function deliverFromArrival(page: Page, isMobile: boolean) {
  const handoff = await expectArrivalReady(page, isMobile);
  await handoff.click();
  const contracts = contractsPanel(page);
  const deliver = contracts.getByRole("button", {
    name: "Livrer la cargaison",
    exact: true,
  });
  await expect(
    contracts.getByRole("heading", { name: "Contrats du port" }),
  ).toBeFocused();
  await deliver.click();
  await expect(
    contracts.getByText("Livraisons terminées 1", { exact: true }),
  ).toBeVisible();
}

test("retrouve le fret dès l’arrivée par le large", async ({
  page,
  isMobile,
}) => {
  await acceptFreight(page, isMobile);
  await followFreight(page);
  await sailOffshore(page, destination);
  await expect(
    page.getByRole("region", { name: "La chaloupe renversée" }),
  ).toHaveCount(0);
  await expectArrivalReady(page, isMobile);
  await page.reload();
  await deliverFromArrival(page, isMobile);
});

test("retrouve le fret à l’escale après avoir résolu une rencontre en mer", async ({
  page,
  isMobile,
}) => {
  await acceptFreight(page, isMobile);
  await followFreight(page);
  await sailOffshore(page, "Moulins Gris");
  await openVoyage(page, "Escale");
  const activities = page.getByRole("region", {
    name: "Activités",
    exact: true,
  });
  await activities
    .getByRole("button", { name: "S’entraîner", exact: true })
    .click();
  await activities
    .getByRole("button", { name: "Se reposer", exact: true })
    .click();

  await followFreight(page);
  await sailOffshore(page, destination);
  const encounter = page.getByRole("region", {
    name: "La chaloupe renversée",
    exact: true,
  });
  await expect(encounter).toBeFocused();
  await page.reload();
  await expect(encounter).toBeFocused();
  await encounter
    .getByRole("button", { name: "Prévenir les secours", exact: true })
    .click();
  await expect(encounter).toHaveCount(0);
  await expect(
    currentStop(page).getByText("La chaloupe renversée", { exact: true }),
  ).toBeVisible();
  await deliverFromArrival(page, isMobile);
});
