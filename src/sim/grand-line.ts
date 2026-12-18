import { awardCareerPractice } from "./careers";
import {
  alubarna,
  drumIsland,
  jaya,
  littleGarden,
  loguetown,
  nanohana,
  skypiea,
  twinCape,
  waterSeven,
  whiskyPeak,
} from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import { consumeWindGift, getWindGiftDiscount } from "./gifts";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  Island,
} from "./model";
import { hoursUntilLittleGardenReady } from "./paradise";
import { advanceTurn, portClock, statForecast, statsAfterCost } from "./turn";

export const logPoseCalibrationHours = 6;
export const reverseMountainJournalTitle = "Passage de Reverse Mountain";
export const grandLinePortIds: readonly string[] = [
  twinCape.id,
  whiskyPeak.id,
  littleGarden.id,
  drumIsland.id,
  nanohana.id,
  alubarna.id,
  jaya.id,
  skypiea.id,
  waterSeven.id,
];
const crossingEffects = { health: -6, morale: 6, reputation: 4 };

interface PassageForecast {
  cost: ActionCost;
  blockReason: string | null;
}

interface GrandLineStatus {
  region: "east-blue" | "grand-line";
  stage: "chart" | "to-loguetown" | "cross" | "calibrating" | "ready";
  chart: PassageForecast | null;
  crossing: (PassageForecast & { effects: ActivityForecastEffect[] }) | null;
  logPose: { hoursRemaining: number } | null;
}

export function isGrandLinePort(id: string): boolean {
  return grandLinePortIds.includes(id);
}

export function areGrandLineNeighbors(
  originId: string,
  destinationId: string,
): boolean {
  if (originId === skypiea.id || destinationId === skypiea.id) return false;
  if (originId === waterSeven.id) return destinationId === jaya.id;
  if (destinationId === waterSeven.id) return originId === jaya.id;
  if (originId === jaya.id) return destinationId === nanohana.id;
  if (destinationId === jaya.id) return originId === nanohana.id;
  const originIndex = grandLinePortIds.indexOf(originId);
  const destinationIndex = grandLinePortIds.indexOf(destinationId);
  return (
    originIndex >= 0 &&
    destinationIndex >= 0 &&
    Math.abs(originIndex - destinationIndex) === 1
  );
}

export function getRegionalPorts(state: GameState): Island[] {
  return state.islands.filter(
    ({ id }) => isGrandLinePort(id) === Boolean(state.grandLine),
  );
}

function hoursUntilLogPoseReady(state: GameState): number {
  if (!state.grandLine) return 0;
  return Math.max(
    0,
    state.grandLine.logReadyAt - portClock(state.day, state.hour),
  );
}

export function getRegionPassageBlockReason(
  state: GameState,
  destinationId: string,
): string | null {
  const route = state.grandLine;
  if (!route)
    return isGrandLinePort(destinationId)
      ? "Franchissez Reverse Mountain pour entrer sur Grand Line."
      : null;
  if (!isGrandLinePort(destinationId))
    return "Le passage de Reverse Mountain est à sens unique. East Blue reste derrière vous.";
  if (destinationId === state.location) return null;
  if (state.location === skypiea.id)
    return "Redescendez vers Jaya via les Routes célestes.";
  if (destinationId === skypiea.id)
    return "Le passage vers Skypiea se prépare à Jaya, dans les Routes célestes.";
  if (!areGrandLineNeighbors(state.location, destinationId))
    return "Cette escale demande de suivre les liaisons de la carte.";
  if (state.location === twinCape.id && hoursUntilLogPoseReady(state) > 0)
    return "Le Log Pose se règle encore au Cap des Jumeaux.";
  if (destinationId === littleGarden.id) {
    if (
      state.location === whiskyPeak.id &&
      route.littleGardenReadyAt === undefined
    )
      return "Relevez le cap vers Little Garden à Whisky Peak.";
    if (hoursUntilLittleGardenReady(state) > 0)
      return "Le Log Pose se règle encore à Whisky Peak.";
  }
  if (destinationId === drumIsland.id && !route.drumCharted)
    return "Obtenez l’Eternal Pose de Drum à Little Garden.";
  if (destinationId === nanohana.id && !route.nanohanaCharted)
    return "Relevez la route vers Nanohana à Drum.";
  if (destinationId === alubarna.id && !route.alabastaRoute)
    return "Préparez la route du désert à Nanohana.";
  if (destinationId === jaya.id && !route.jayaCharted)
    return "Relevez le cap vers Jaya à Nanohana après avoir visité Alubarna.";
  if (destinationId === waterSeven.id && !route.waterSevenCharted)
    return "Relevez le cap vers Water Seven depuis Jaya après le relevé de Skypiea.";
  return null;
}

function hasLoguetown(state: GameState): boolean {
  return state.islands.some(({ id }) => id === loguetown.id);
}

function chartPlan(state: GameState): PassageForecast {
  const cost = { hours: hoursFor(state, 1), coins: 0, energy: 0 };
  if (hasLoguetown(state))
    return {
      cost,
      blockReason: "La route de Loguetown figure déjà sur la carte.",
    };
  if (state.pendingEvent)
    return { cost, blockReason: "Terminez la rencontre en cours." };
  if (state.visited.length < 2)
    return {
      cost,
      blockReason: "Découvrez deux îles pour relever la route de Loguetown.",
    };
  return { cost, blockReason: null };
}

function crossingBlock(
  state: GameState,
  cost: ActionCost,
  logReadyAt: number,
): string | null {
  if (state.grandLine || state.location !== loguetown.id)
    return "Le passage vers Reverse Mountain part de Loguetown.";
  if (state.pendingEvent) return "Terminez la rencontre en cours.";
  if (state.contractBook?.active)
    return "Livrez ou abandonnez le fret en cours avant de quitter East Blue.";
  if (state.stats.health < 12)
    return "Santé trop faible pour franchir Reverse Mountain. Prenez du repos.";
  if (!Number.isSafeInteger(logReadyAt))
    return "L’horloge ne permet plus de prévoir ce passage.";
  return resourceBlock(state, cost);
}

function crossingPlan(state: GameState) {
  const windDiscount = getWindGiftDiscount(state);
  const cost = {
    hours: hoursFor(state, 8),
    energy: energyFor(state, 28) - windDiscount,
    coins: 15,
  };
  const logReadyAt =
    portClock(state.day, state.hour) + cost.hours + logPoseCalibrationHours;
  return {
    cost,
    blockReason: crossingBlock(state, cost, logReadyAt),
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, crossingEffects),
    ),
    windDiscount,
    logReadyAt,
  };
}

export function getGrandLineStatus(state: GameState): GrandLineStatus {
  if (state.grandLine) {
    const hoursRemaining = hoursUntilLogPoseReady(state);
    return {
      region: "grand-line",
      stage: hoursRemaining > 0 ? "calibrating" : "ready",
      chart: null,
      crossing: null,
      logPose: { hoursRemaining },
    };
  }
  if (!hasLoguetown(state))
    return {
      region: "east-blue",
      stage: "chart",
      chart: chartPlan(state),
      crossing: null,
      logPose: null,
    };
  if (state.location === loguetown.id) {
    const { cost, blockReason, effects } = crossingPlan(state);
    return {
      region: "east-blue",
      stage: "cross",
      chart: null,
      crossing: { cost, blockReason, effects },
      logPose: null,
    };
  }
  return {
    region: "east-blue",
    stage: "to-loguetown",
    chart: null,
    crossing: null,
    logPose: null,
  };
}

export function chartLoguetown(state: GameState): GameState {
  const { cost, blockReason } = chartPlan(state);
  if (blockReason) return state;
  return advanceTurn(
    { ...state, islands: [...state.islands, loguetown] },
    cost,
    {},
    "Route de Loguetown relevée",
    "Les cartes du port vous indiquent une route vers Loguetown, dernière escale avant Reverse Mountain.",
  );
}

export function crossReverseMountain(state: GameState): GameState {
  const { cost, blockReason, windDiscount, logReadyAt } = crossingPlan(state);
  if (blockReason) return state;
  const departure = windDiscount > 0 ? consumeWindGift(state) : state;
  const arrival = awardCareerPractice(
    {
      ...departure,
      location: twinCape.id,
      islands: [...departure.islands, twinCape, whiskyPeak],
      visited: [...departure.visited, twinCape.id],
      grandLine: { logReadyAt },
    },
    "first-visit",
  );
  const windNote =
    windDiscount > 0 ? " Le Souffle des alizés allège la traversée." : "";
  return advanceTurn(
    arrival,
    cost,
    crossingEffects,
    reverseMountainJournalTitle,
    `Les courants de Reverse Mountain vous emportent vers le Cap des Jumeaux. Au phare, vous obtenez un Log Pose qui commence à se régler.${windNote}`,
  );
}
