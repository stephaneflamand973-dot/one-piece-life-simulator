import { drumIsland, littleGarden, whiskyPeak } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type { ActionCost, ActivityForecastEffect, GameState } from "./model";
import { advanceTurn, portClock, statForecast, statsAfterCost } from "./turn";

export const littleGardenCalibrationHours = 8;
const expeditionEffects = { skill: 2, reputation: 3 };

interface ParadiseAction {
  label: string;
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
}

interface ParadiseStatus {
  stage:
    | "none"
    | "chart"
    | "tracking"
    | "sail-little-garden"
    | "expedition"
    | "sail-drum"
    | "drum";
  action: ParadiseAction | null;
  hoursRemaining: number;
}

const offRoute: ParadiseStatus = {
  stage: "none",
  action: null,
  hoursRemaining: 0,
};

export function hoursUntilLittleGardenReady(state: GameState): number {
  const readyAt = state.grandLine?.littleGardenReadyAt;
  return readyAt === undefined
    ? 0
    : Math.max(0, readyAt - portClock(state.day, state.hour));
}

function chartPlan(state: GameState) {
  const cost = { hours: hoursFor(state, 1), coins: 0, energy: 0 };
  const now = portClock(state.day, state.hour);
  const readyAt = now + cost.hours + littleGardenCalibrationHours;
  const route = state.grandLine;
  let blockReason: string | null = null;
  if (!route || state.location !== whiskyPeak.id)
    blockReason = "Rejoignez Whisky Peak pour relever ce cap.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  else if (route.logReadyAt > now)
    blockReason = "Le Log Pose se règle encore au Cap des Jumeaux.";
  else if (
    route.littleGardenReadyAt !== undefined ||
    state.islands.some(({ id }) => id === littleGarden.id)
  )
    blockReason = "Le cap vers Little Garden figure déjà sur la carte.";
  else if (!Number.isSafeInteger(readyAt))
    blockReason = "L’horloge ne permet plus de relever ce cap.";

  const action: ParadiseAction = {
    label: "Relever le cap vers Little Garden",
    cost,
    effects: [],
    blockReason,
  };
  return { action, readyAt };
}

function expeditionPlan(state: GameState): ParadiseAction {
  const cost = {
    hours: hoursFor(state, 4),
    coins: 0,
    energy: energyFor(state, 20),
  };
  let blockReason: string | null;
  if (!state.grandLine || state.location !== littleGarden.id)
    blockReason = "Rejoignez Little Garden pour aider les navigateurs.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  else if (
    state.grandLine.drumCharted ||
    state.islands.some(({ id }) => id === drumIsland.id)
  )
    blockReason = "Vous avez déjà obtenu l’Eternal Pose de Drum.";
  else if (state.stats.health < 12)
    blockReason = "Santé trop faible pour cette expédition. Prenez du repos.";
  else if (!Number.isSafeInteger(portClock(state.day, state.hour) + cost.hours))
    blockReason = "L’horloge ne permet plus de prévoir cette expédition.";
  else blockReason = resourceBlock(state, cost);

  return {
    label: "Aider les navigateurs",
    cost,
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, expeditionEffects),
    ),
    blockReason,
  };
}

export function getParadiseStatus(state: GameState): ParadiseStatus {
  const route = state.grandLine;
  if (!route) return offRoute;

  if (state.location === whiskyPeak.id) {
    if (route.littleGardenReadyAt === undefined)
      return {
        stage: "chart",
        action: chartPlan(state).action,
        hoursRemaining: 0,
      };

    const hoursRemaining = hoursUntilLittleGardenReady(state);
    return {
      stage: hoursRemaining > 0 ? "tracking" : "sail-little-garden",
      action: null,
      hoursRemaining,
    };
  }
  if (state.location === littleGarden.id)
    return route.drumCharted
      ? { stage: "sail-drum", action: null, hoursRemaining: 0 }
      : {
          stage: "expedition",
          action: expeditionPlan(state),
          hoursRemaining: 0,
        };
  if (state.location === drumIsland.id)
    return { stage: "drum", action: null, hoursRemaining: 0 };
  return offRoute;
}

export function chartLittleGarden(state: GameState): GameState {
  const { action, readyAt } = chartPlan(state);
  if (action.blockReason || !state.grandLine) return state;
  return advanceTurn(
    {
      ...state,
      islands: [...state.islands, littleGarden],
      grandLine: { ...state.grandLine, littleGardenReadyAt: readyAt },
    },
    action.cost,
    {},
    "Cap vers Little Garden relevé",
    "Vous reportez Little Garden sur la carte. Le Log Pose a besoin de huit heures pour se régler à Whisky Peak.",
  );
}

export function acquireDrumPose(state: GameState): GameState {
  const { cost, blockReason } = expeditionPlan(state);
  if (blockReason || !state.grandLine) return state;
  return advanceTurn(
    {
      ...state,
      islands: [...state.islands, drumIsland],
      grandLine: { ...state.grandLine, drumCharted: true },
    },
    cost,
    expeditionEffects,
    "Eternal Pose de Drum obtenu",
    "Vous aidez des navigateurs à remettre leur embarcation à flot. En échange, ils vous confient un Eternal Pose qui pointe vers l’île de Drum.",
  );
}
