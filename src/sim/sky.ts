import { awardCareerPractice } from "./careers";
import { jaya, skypiea } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  Stats,
} from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

const actions = {
  prepare: {
    label: "Préparer la traversée céleste",
    description:
      "Renforcez l’équipement du navire et reportez les horaires du courant dans le carnet.",
    cost: { hours: 2, energy: 8, coins: 4 },
    effects: {},
    journal:
      "Avec le dossier de Jaya, vous repérez deux créneaux quotidiens pour emprunter le Knock-Up Stream.",
  },
  wait: {
    label: "Attendre le prochain courant",
    description: "Restez à Jaya jusqu’à l’ouverture du prochain créneau.",
    cost: { hours: 0, energy: 0, coins: 0 },
    effects: {},
    journal: "La colonne d’eau se forme au large de Jaya.",
  },
  ascend: {
    label: "Franchir le Knock-Up Stream",
    description: "Profitez du courant ascendant pour gagner la mer de nuages.",
    cost: { hours: 4, energy: 20, coins: 8 },
    effects: { health: -4 },
    journal: "Le courant vous élève jusqu’à l’île des Anges, à Skypiea.",
  },
  survey: {
    label: "Relever la mer de nuages",
    description:
      "Depuis l’île des Anges, notez les marées de nuages et repérez les balises du rivage.",
    cost: { hours: 3, energy: 10, coins: 0 },
    effects: { skill: 3, reputation: 2 },
    journal:
      "Vos relevés de la mer de nuages dessinent les premiers repères autour de l’île des Anges.",
  },
  descend: {
    label: "Redescendre vers Jaya",
    description: "Quittez la mer de nuages et reprenez le cap de Mock Town.",
    cost: { hours: 4, energy: 16, coins: 0 },
    effects: {},
    journal: "Vous retrouvez la mer et accostez de nouveau à Jaya.",
  },
} as const;

export type SkyActionId = keyof typeof actions;

type SkyStage = "none" | "prepare" | "ascent" | "island";

const minSkyHealth = 12;

interface SkyActionForecast {
  id: SkyActionId;
  label: string;
  description: string;
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
  missingResources?: { health: number; energy: number; coins: number };
}

interface SkyStatus {
  stage: SkyStage;
  hoursUntilCurrent: number;
  actions: SkyActionForecast[];
  surveyed: boolean;
}

function skyStage(state: GameState): SkyStage {
  const route = state.grandLine;
  if (
    !route?.jayaCharted ||
    !route.jayaClues?.currents ||
    !route.jayaClues.witnesses
  )
    return "none";
  if (state.location === skypiea.id && route.skyPrepared) return "island";
  if (state.location !== jaya.id) return "none";
  return route.skyPrepared ? "ascent" : "prepare";
}

function hoursUntilCurrent(state: GameState): number {
  return Math.max(0, 6 - (state.hour % 12));
}

function blockReason(state: GameState, id: SkyActionId, cost: ActionCost) {
  const stage = skyStage(state);
  if (id === "prepare") {
    if (stage === "ascent" || stage === "island")
      return "Les préparatifs de la traversée sont terminés.";
    if (stage !== "prepare")
      return "Terminez le dossier du Knock-Up Stream à Jaya.";
  } else if (id === "survey" || id === "descend") {
    if (stage !== "island") return "Rejoignez d’abord Skypiea.";
    if (id === "survey" && state.grandLine?.skySurveyed)
      return "Le relevé de la mer de nuages figure déjà dans le carnet.";
  } else if (stage !== "ascent") {
    return "Préparez la traversée céleste à Jaya.";
  }

  if (state.pendingEvent) return "Terminez la rencontre en cours.";
  if (id === "wait")
    return cost.hours === 0 ? "Le courant est déjà favorable." : null;
  if (id === "ascend") {
    if (state.contractBook?.active)
      return "Livrez ou abandonnez le fret en cours avant de monter à Skypiea.";
    if (hoursUntilCurrent(state) > 0)
      return "Le prochain courant n’est pas encore ouvert.";
  }
  if (state.stats.health < minSkyHealth)
    return "Santé trop faible pour cette action. Prenez du repos.";
  return resourceBlock(state, cost);
}

function actionPlan(state: GameState, id: SkyActionId) {
  const action = actions[id];
  const cost = {
    hours:
      id === "wait"
        ? hoursUntilCurrent(state)
        : hoursFor(state, action.cost.hours),
    energy: energyFor(state, action.cost.energy),
    coins: action.cost.coins,
  };
  const discovery = id === "ascend" && !state.visited.includes(skypiea.id);
  const changes: Partial<Stats> = discovery
    ? { ...action.effects, morale: 6, reputation: 3 }
    : action.effects;
  return {
    action,
    cost,
    changes,
    discovery,
    reason: blockReason(state, id, cost),
  };
}

export function getSkyStatus(state: GameState): SkyStatus {
  const stage = skyStage(state);
  const remaining = hoursUntilCurrent(state);
  const surveyed = state.grandLine?.skySurveyed === true;
  const available: SkyActionId[] = [];

  if (stage === "prepare") available.push("prepare");
  if (stage === "ascent") {
    if (remaining > 0) available.push("wait");
    available.push("ascend");
  }
  if (stage === "island") {
    if (!surveyed) available.push("survey");
    available.push("descend");
  }

  return {
    stage,
    hoursUntilCurrent: remaining,
    surveyed,
    actions: available.map((id) => {
      const { action, cost, changes, reason } = actionPlan(state, id);
      return {
        id,
        label: action.label,
        description: action.description,
        cost,
        effects: statForecast(
          state.stats,
          statsAfterCost(state.stats, cost, changes),
        ),
        blockReason: reason,
        missingResources:
          id === "ascend" && !state.pendingEvent && !state.contractBook?.active
            ? {
                health: Math.max(0, minSkyHealth - state.stats.health),
                energy: Math.max(0, cost.energy - state.stats.energy),
                coins: Math.max(0, cost.coins - state.stats.coins),
              }
            : undefined,
      };
    }),
  };
}

export function performSkyAction(state: GameState, id: SkyActionId): GameState {
  if (!Object.hasOwn(actions, id) || !state.grandLine) return state;
  const { action, cost, changes, discovery, reason } = actionPlan(state, id);
  if (reason) return state;

  let next = state;
  switch (id) {
    case "prepare":
      next = { ...state, grandLine: { ...state.grandLine, skyPrepared: true } };
      break;
    case "survey":
      next = { ...state, grandLine: { ...state.grandLine, skySurveyed: true } };
      break;
    case "ascend":
      next = { ...state, location: skypiea.id };
      if (discovery) {
        next = awardCareerPractice(
          {
            ...next,
            islands: [...state.islands, skypiea],
            visited: [...state.visited, skypiea.id],
          },
          "first-visit",
        );
      }
      break;
    case "descend":
      next = { ...state, location: jaya.id };
      break;
  }

  return advanceTurn(next, cost, changes, action.label, action.journal);
}
