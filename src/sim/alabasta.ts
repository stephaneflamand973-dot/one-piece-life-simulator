import { awardCareerPractice } from "./careers";
import { alubarna, drumIsland, nanohana } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  AlabastaRoute,
  GameState,
  Stats,
} from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

interface AlabastaAction {
  id: "chart" | AlabastaRoute;
  label: string;
  description: string;
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
}

interface AlabastaStatus {
  stage: "none" | "chart" | "sail-nanohana" | "prepare" | "caravan";
  actions: AlabastaAction[];
}

interface CaravanForecast {
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
  hot: boolean;
}

const preparations = {
  oases: {
    label: "Ravitailler les oasis",
    description:
      "Remplissez les réserves d’eau qui jalonnent la route du désert.",
    cost: { hours: 4, energy: 18, coins: 0 },
    effects: { reputation: 4, morale: 3 },
    journal:
      "Les caravanes pourront remplir leurs gourdes aux oasis sur les deux trajets.",
  },
  relays: {
    label: "Préparer les relais",
    description:
      "Organisez les haltes et payez les guides pour raccourcir la traversée.",
    cost: { hours: 3, energy: 12, coins: 8 },
    effects: { skill: 3, reputation: 2 },
    journal:
      "Les guides balisent un itinéraire plus court entre Nanohana et Alubarna.",
  },
} as const;

function chartPlan(state: GameState): AlabastaAction {
  let blockReason: string | null = null;
  if (!state.grandLine || state.location !== drumIsland.id)
    blockReason = "Rejoignez Drum pour relever la route de Nanohana.";
  else if (
    state.grandLine.nanohanaCharted ||
    state.islands.some(({ id }) => id === nanohana.id)
  )
    blockReason = "Nanohana figure déjà sur la carte.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";

  return {
    id: "chart",
    label: "Relever la route vers Nanohana",
    description:
      "Les navigateurs de Drum vous indiquent le cap vers le port d’Alabasta.",
    cost: { hours: hoursFor(state, 1), energy: 0, coins: 0 },
    effects: [],
    blockReason,
  };
}

function preparationPlan(state: GameState, id: AlabastaRoute): AlabastaAction {
  const preparation = preparations[id];
  const cost = {
    hours: hoursFor(state, preparation.cost.hours),
    energy: energyFor(state, preparation.cost.energy),
    coins: preparation.cost.coins,
  };
  let blockReason: string | null;
  if (!state.grandLine?.nanohanaCharted || state.location !== nanohana.id)
    blockReason = "Rejoignez Nanohana pour préparer la route du désert.";
  else if (
    state.grandLine.alabastaRoute ||
    state.islands.some(({ id }) => id === alubarna.id)
  )
    blockReason = "Les préparatifs de la caravane sont déjà terminés.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  else if (state.stats.health < 12)
    blockReason = "Santé trop faible pour ces préparatifs. Prenez du repos.";
  else blockReason = resourceBlock(state, cost);

  return {
    id,
    label: preparation.label,
    description: preparation.description,
    cost,
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, preparation.effects),
    ),
    blockReason,
  };
}

export function getAlabastaStatus(state: GameState): AlabastaStatus {
  const route = state.grandLine;
  if (route && state.location === drumIsland.id)
    return route.nanohanaCharted
      ? { stage: "sail-nanohana", actions: [] }
      : { stage: "chart", actions: [chartPlan(state)] };
  if (route?.nanohanaCharted && state.location === nanohana.id)
    return route.alabastaRoute
      ? { stage: "caravan", actions: [] }
      : {
          stage: "prepare",
          actions: [
            preparationPlan(state, "oases"),
            preparationPlan(state, "relays"),
          ],
        };
  if (route?.alabastaRoute && state.location === alubarna.id)
    return { stage: "caravan", actions: [] };
  return { stage: "none", actions: [] };
}

export function chartNanohana(state: GameState): GameState {
  const { cost, blockReason } = chartPlan(state);
  if (blockReason || !state.grandLine) return state;
  return advanceTurn(
    {
      ...state,
      islands: [...state.islands, nanohana],
      grandLine: { ...state.grandLine, nanohanaCharted: true },
    },
    cost,
    {},
    "Route de Nanohana relevée",
    "Vous reportez Nanohana sur la carte. Depuis Drum, le cap mène à la côte d’Alabasta.",
  );
}

export function prepareAlabastaRoute(
  state: GameState,
  id: AlabastaRoute,
): GameState {
  const { cost, blockReason } = preparationPlan(state, id);
  if (blockReason || !state.grandLine) return state;
  const preparation = preparations[id];
  return advanceTurn(
    {
      ...state,
      islands: [...state.islands, alubarna],
      grandLine: { ...state.grandLine, alabastaRoute: id },
    },
    cost,
    preparation.effects,
    preparation.label,
    preparation.journal,
  );
}

export function isCaravanLeg(originId: string, destinationId: string): boolean {
  return (
    (originId === nanohana.id && destinationId === alubarna.id) ||
    (originId === alubarna.id && destinationId === nanohana.id)
  );
}

function caravanPlan(state: GameState, destinationId: string) {
  if (!isCaravanLeg(state.location, destinationId)) return null;
  const route = state.grandLine?.alabastaRoute;
  const destination = destinationId === nanohana.id ? nanohana : alubarna;
  const discovered = !state.visited.includes(destinationId);
  const hot = state.hour >= 6 && state.hour <= 17;
  const cost = {
    hours: hoursFor(state, route === "relays" ? 6 : 8),
    energy: energyFor(state, route === "oases" ? 20 : 26) + (hot ? 6 : 0),
    coins: 12,
  };
  const effects: Partial<Stats> = discovered
    ? { morale: 5, reputation: 2 }
    : { morale: 2 };
  if (hot) effects.health = -4;

  let blockReason: string | null;
  if (!route || !state.islands.some(({ id }) => id === destinationId))
    blockReason = "Préparez la route du désert à Nanohana.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  else if (state.stats.health < 12)
    blockReason =
      "Santé trop faible pour traverser le désert. Prenez du repos.";
  else blockReason = resourceBlock(state, cost);

  return { cost, effects, blockReason, hot, destination, discovered };
}

export function getCaravanForecast(
  state: GameState,
  destinationId: string,
): CaravanForecast | null {
  const plan = caravanPlan(state, destinationId);
  if (!plan) return null;
  const { cost, effects, blockReason, hot } = plan;
  return {
    cost,
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, effects),
    ),
    blockReason,
    hot,
  };
}

export function caravanTravel(
  state: GameState,
  destinationId: string,
): GameState {
  const plan = caravanPlan(state, destinationId);
  if (!plan || plan.blockReason) return state;
  const { cost, effects, hot, destination, discovered } = plan;
  const next = {
    ...state,
    location: destinationId,
    visited: discovered ? [...state.visited, destinationId] : state.visited,
  };
  const conditions = hot
    ? "La chaleur du départ éprouve l’équipage."
    : "L’équipage profite de la fraîcheur au départ.";
  return advanceTurn(
    discovered ? awardCareerPractice(next, "first-visit") : next,
    cost,
    effects,
    `Caravane vers ${destination.name}`,
    `${conditions} ${destination.description}`,
  );
}
