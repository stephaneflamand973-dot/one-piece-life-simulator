import type { Page } from "@playwright/test";

type Section = "Escale" | "Carte" | "Port" | "Équipage" | "Journal";
type Detail =
  | "Contacts"
  | "Contrats"
  | "Marché"
  | "Carrière"
  | "Pavillon"
  | "Dons"
  | "Pouvoirs"
  | "Duel";

export async function openVoyage(
  page: Page,
  section: Section,
  detail?: Detail,
) {
  const navigation = page.getByRole("navigation", {
    name: "Navigation du carnet",
  });
  const link = navigation.getByRole("link", { name: section, exact: true });
  if ((await link.getAttribute("aria-current")) !== "page") await link.click();
  if (detail) {
    const subnavigation = page.getByRole("navigation", {
      name: section === "Port" ? "Services du port" : "Options d’équipage",
    });
    const choice = subnavigation.getByRole("link", {
      name: detail,
      exact: true,
    });
    if ((await choice.getAttribute("aria-current")) !== "page")
      await choice.click();
  }
}
