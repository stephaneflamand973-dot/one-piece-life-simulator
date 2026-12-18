import {
  getTravelCost,
  hoursFor,
  hullResistance,
  resourceBlock,
} from "./costs";
import { isCaravanLeg } from "./alabasta";
import { getWindGiftDiscount } from "./gifts";
import { getRegionPassageBlockReason } from "./grand-line";
import type {
  ActionCost,
  GameState,
  Island,
  Stats,
  WorldConfig,
} from "./model";
import { hashSeed, randomStep } from "./random";

export type TravelRoute = "coastal" | "offshore";
export type TravelWeather = "fair" | "swell" | "gale";

export function travelJournalTitle(destination: string) {
  return `Traversée vers ${destination}`;
}

const weatherThresholds: Record<
  WorldConfig["climate"],
  { fair: number; swell: number }
> = {
  temperate: { fair: 0.6, swell: 0.9 },
  tropical: { fair: 0.4, swell: 0.8 },
  harsh: { fair: 0.2, swell: 0.6 },
};

const offshoreConditions = {
  fair: {
    label: "Vent portant",
    hoursSaved: 2,
    energy: 4,
    health: 0,
    encounter: 0,
  },
  swell: {
    label: "Houle",
    hoursSaved: 1,
    energy: 7,
    health: -4,
    encounter: 0.1,
  },
  gale: {
    label: "Rafales",
    hoursSaved: 1,
    energy: 10,
    health: -8,
    encounter: 0.2,
  },
} as const;

function weatherFor(state: GameState, islandId: string): TravelWeather {
  const seed = hashSeed(
    JSON.stringify([state.world.seed, state.day, state.location, islandId]),
  );
  const { value } = randomStep(seed);
  const thresholds = weatherThresholds[state.world.climate];
  if (value < thresholds.fair) return "fair";
  return value < thresholds.swell ? "swell" : "gale";
}

function blockReason(
  state: GameState,
  island: Island | undefined,
  cost: ActionCost,
) {
  if (!island) return "Cette île ne figure pas sur la carte.";
  if (state.location === island.id) return "Vous êtes déjà sur cette île.";
  if (isCaravanLeg(state.location, island.id))
    return "Rejoignez cette escale en caravane.";
  if (state.pendingEvent)
    return "Prenez d'abord une décision sur l'événement en cours.";
  if (state.stats.health < 12)
    return "Santé trop faible pour voyager. Prenez du repos.";
  return (
    getRegionPassageBlockReason(state, island.id) ?? resourceBlock(state, cost)
  );
}

export function getTravelPlan(
  state: GameState,
  islandId: string,
  route: TravelRoute,
) {
  const island = state.islands.find(({ id }) => id === islandId);
  const discovered = !state.visited.includes(islandId);
  const weather = weatherFor(state, islandId);
  const conditions = offshoreConditions[weather];
  const offshore = route === "offshore" ? conditions : null;
  const baseCost = getTravelCost(state);
  const windDiscount = Math.min(baseCost.energy, getWindGiftDiscount(state));
  const coastCost = { ...baseCost, energy: baseCost.energy - windDiscount };
  const cost = offshore
    ? {
        ...coastCost,
        hours: Math.max(
          1,
          coastCost.hours - hoursFor(state, offshore.hoursSaved),
        ),
        energy: coastCost.energy + offshore.energy,
      }
    : coastCost;
  const effects: Partial<Stats> = discovered
    ? { morale: 7, reputation: 2 }
    : { morale: 2 };
  const weatherDamage = Math.max(0, -(offshore?.health ?? 0));
  const hullProtection =
    state.grandLine?.waterSevenRefit === "hull"
      ? Math.min(weatherDamage, hullResistance)
      : 0;
  if (weatherDamage > hullProtection)
    effects.health = hullProtection - weatherDamage;
  const weatherNote = offshore
    ? ` Passage au large. Météo : ${offshore.label}.`
    : "";
  const refitNote =
    state.grandLine?.waterSevenRefit === "rigging"
      ? " Le gréement allège la traversée."
      : hullProtection > 0
        ? " La coque renforcée amortit les chocs."
        : "";

  return {
    island,
    discovered,
    cost,
    windDiscount,
    hullProtection,
    weather,
    weatherLabel: conditions.label,
    effects,
    blockReason: blockReason(state, island, cost),
    encounterModifier: offshore?.encounter ?? 0,
    journalSuffix: weatherNote + refitNote,
  };
}
