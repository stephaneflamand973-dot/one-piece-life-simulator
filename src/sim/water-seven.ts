import { jaya, waterSeven } from "./content";
import {
  energyFor,
  getActivityCost,
  hoursFor,
  hullResistance,
  resourceBlock,
  riggingSaving,
} from "./costs";
import type { ActionCost, GameState, WaterSevenRefit } from "./model";
import { advanceTurn } from "./turn";

export type WaterSevenActionId = "chart" | WaterSevenRefit;

export interface WaterSevenActionForecast {
  id: WaterSevenActionId;
  label: string;
  description: string;
  cost: ActionCost;
  blockReason: string | null;
  needsRecovery: boolean;
}

export interface WaterSevenStatus {
  stage: "none" | "chart" | "route" | "shipyard";
  refit?: WaterSevenRefit;
  actions: WaterSevenActionForecast[];
}

const shipyardCost = { hours: 3, energy: 12, coins: 18 };
const actions = {
  chart: {
    label: "Relever le cap vers Water Seven",
    description:
      "À Jaya, croisez votre relevé de Skypiea avec les cartes des équipages de passage pour ouvrir la route vers les chantiers navals.",
    cost: { hours: 2, energy: 6, coins: 0 },
    journal: "La route maritime entre Jaya et Water Seven figure sur la carte.",
  },
  hull: {
    label: "Renforcer la coque",
    description: `Au large, la coque préserve jusqu’à ${hullResistance} points de santé par gros temps.`,
    cost: shipyardCost,
    journal:
      "Les charpentiers renforcent la coque. Elle réduit les pertes de santé dues à la houle et aux rafales au large.",
  },
  rigging: {
    label: "Optimiser le gréement",
    description: `En mer, le coût baisse de ${riggingSaving} points d’énergie avant les alizés.`,
    cost: shipyardCost,
    journal:
      "Les charpentiers optimisent le gréement. Les traversées côtières et au large coûtent désormais moins d’énergie.",
  },
} as const;

function offer(
  state: GameState,
  id: WaterSevenActionId,
): WaterSevenActionForecast {
  const { label, description, cost: base } = actions[id];
  const cost = {
    hours: hoursFor(state, base.hours),
    energy: energyFor(state, base.energy),
    coins: base.coins,
  };
  const action = { id, label, description, cost };
  if (state.pendingEvent) {
    return {
      ...action,
      blockReason: "Terminez la rencontre en cours.",
      needsRecovery: false,
    };
  }
  if (state.grandLine?.waterSevenRefit === id) {
    return {
      ...action,
      blockReason: "Cet aménagement est déjà installé.",
      needsRecovery: false,
    };
  }
  let reason =
    state.stats.health < 12
      ? "Santé trop faible pour cette action. Prenez du repos."
      : resourceBlock(state, cost);
  if (state.stats.coins < cost.coins && state.stats.health >= 12) {
    const missing = cost.coins - state.stats.coins;
    const needRest = state.stats.energy < getActivityCost(state, "work").energy;
    reason = `Il manque ${missing} pièce${missing > 1 ? "s" : ""}.`;
    if (needRest) reason += " Reposez-vous avant de travailler.";
  }
  return { ...action, blockReason: reason, needsRecovery: reason !== null };
}

export function getWaterSevenStatus(state: GameState): WaterSevenStatus {
  const route = state.grandLine;
  if (route?.waterSevenCharted && state.location === waterSeven.id) {
    return {
      stage: "shipyard",
      refit: route.waterSevenRefit,
      actions: [offer(state, "hull"), offer(state, "rigging")],
    };
  }
  if (route?.skySurveyed && state.location === jaya.id) {
    return route.waterSevenCharted
      ? { stage: "route", actions: [] }
      : { stage: "chart", actions: [offer(state, "chart")] };
  }
  return { stage: "none", actions: [] };
}

export function performWaterSevenAction(
  state: GameState,
  id: WaterSevenActionId,
): GameState {
  if (!state.grandLine) return state;
  const action = getWaterSevenStatus(state).actions.find(
    (step) => step.id === id,
  );
  if (!action || action.blockReason) return state;

  const next: GameState =
    id === "chart"
      ? {
          ...state,
          grandLine: { ...state.grandLine, waterSevenCharted: true },
          islands: [...state.islands, waterSeven],
        }
      : { ...state, grandLine: { ...state.grandLine, waterSevenRefit: id } };
  return advanceTurn(next, action.cost, {}, action.label, actions[id].journal);
}
