import { expect, test } from "@playwright/test";
import { openVoyage } from "./voyage-navigation";

test("une marchande prudente découvre l’archipel en s’adaptant aux blocages", async ({
  page,
}, testInfo) => {
  test.slow();
  await page.goto("/");
  await page.getByLabel("Graine du monde").fill("atlas-52");
  for (const setting of ["Rude", "Survie", "Rapide"]) {
    await page.getByText(setting, { exact: true }).click();
  }
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page.getByLabel("Nom", { exact: true }).fill("Alba Nacre");
  await page.getByLabel("Carrière", { exact: true }).fill("Marchand");
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page.getByRole("button", { name: "Prendre le large" }).click();
  await openVoyage(page, "Carte");

  const chart = page.getByRole("complementary", { name: "Carte des îles" });
  const discovered = chart.getByText("5 îles découvertes sur 5", {
    exact: true,
  });
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  const decisions: string[] = [];
  let resumed = false;

  try {
    for (let turn = 0; turn < 24; turn += 1) {
      if (await encounter.isVisible()) {
        const response = encounter.getByRole("button").last();
        decisions.push(`Rencontre · ${await response.innerText()}`);
        await response.click();
      } else if (await discovered.isVisible()) {
        break;
      } else if (
        !resumed &&
        (await chart
          .getByText("3 îles découvertes sur 5", { exact: true })
          .isVisible())
      ) {
        decisions.push("Rechargement à mi-parcours");
        await page.reload();
        resumed = true;
      } else {
        const nextPort = chart
          .getByRole("listitem")
          .filter({ hasNotText: /Escale actuelle|Déjà visitée/ })
          .getByRole("button", { name: /^Naviguer vers / })
          .first();
        if (await nextPort.isEnabled()) {
          decisions.push(
            (await nextPort.getAttribute("aria-label")) ?? "Traversée",
          );
          await nextPort.click();
        } else {
          const needsCoins = await chart
            .locator("#voyage-passage-block")
            .filter({ hasText: /Pièces insuffisantes/ })
            .isVisible();
          await openVoyage(page, "Escale");
          if (needsCoins && (await work.isEnabled())) {
            decisions.push("Travailler pour financer la traversée");
            await work.click();
          } else {
            decisions.push("Se reposer pour reprendre la mer");
            await rest.click();
          }
          await openVoyage(page, "Carte");
        }
      }
    }

    await expect(discovered).toBeVisible();
    expect(resumed).toBe(true);
    expect(
      decisions.filter((decision) => decision.startsWith("Naviguer vers ")),
    ).toHaveLength(4);
    expect(decisions).toContain("Se reposer pour reprendre la mer");
    expect(decisions).toContain("Travailler pour financer la traversée");
  } finally {
    await testInfo.attach("décisions-de-la-partie", {
      body: decisions.join("\n"),
      contentType: "text/plain",
    });
  }
});

test("retrouve le journal plafonné après plusieurs jours de jeu", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await page
    .getByRole("button", { name: "Récapitulatif", exact: true })
    .click();
  await page.getByRole("button", { name: "Prendre le large" }).click();

  const journal = page.getByRole("region", { name: "Journal de bord" });
  const entries = journal.getByRole("listitem");
  const work = page.getByRole("button", { name: "Travailler", exact: true });
  const rest = page.getByRole("button", { name: "Se reposer", exact: true });
  const encounter = page.getByRole("region", {
    name: /La chaloupe renversée|La carte déchirée|Les feux du solstice|Le grain de travers/,
  });
  const notice = journal.getByText(
    "Les 60 dernières entrées sont conservées.",
    { exact: true },
  );

  await openVoyage(page, "Journal");
  await expect(notice).toBeHidden();
  await openVoyage(page, "Escale");
  for (let turn = 0; turn < 61; turn += 1) {
    if (await encounter.isVisible())
      await encounter.getByRole("button").last().click();
    else if (await work.isEnabled()) await work.click();
    else await rest.click();
  }

  await openVoyage(page, "Journal");
  await expect(entries).toHaveCount(60);
  await expect(notice).toBeVisible();
  const newest = await entries.first().innerText();
  await page.reload();
  await expect(entries).toHaveCount(60);
  await expect(entries.first()).toHaveText(newest, { useInnerText: true });
  await expect(notice).toBeVisible();
});
