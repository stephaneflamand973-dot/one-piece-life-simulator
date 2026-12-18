import {
  activities,
  climateDetail,
  events,
  islands,
  localActivityEvents,
  localActivityText,
  loguetown,
  startingIsland,
} from "./content";
import { awardCareerPractice } from "./careers";
import { getActivityCost, hoursFor, resourceBlock } from "./costs";
import { getDuelPreview, isDuelEvent, playDuelRound } from "./duels";
import { consumeWindGift } from "./gifts";
import { crossReverseMountain as enterGrandLine } from "./grand-line";
import type {
  ActivityForecast,
  ActivityId,
  Character,
  EventId,
  GameState,
  Island,
  PendingEvent,
  Stats,
  WorldConfig,
} from "./model";
import {
  getTravelPlan,
  travelJournalTitle,
  type TravelRoute,
} from "./navigation";
import { getPiratePatrolChance, isPirateCareer } from "./piracy";
import {
  fruitEncounters,
  fruitExploreBonus,
  fruitRestBonus,
  fruitSeaPenalty,
  getActivityFruitNote,
} from "./powerEffects";
import { hashSeed, randomStep } from "./random";
import { advanceTurn, changeStats, statForecast, statsAfterCost } from "./turn";

export {
  describeCareerPractice,
  getCareerBlockReason,
  getCareerPracticeGain,
  getCareerProgress,
  practiceSpecialty,
} from "./careers";
export {
  chartNanohana,
  prepareAlabastaRoute,
  getAlabastaStatus,
  caravanTravel,
  getCaravanForecast,
  isCaravanLeg,
} from "./alabasta";
export type { CareerProgress } from "./careers";

export {
  applyContactAction,
  contactServiceThreshold,
  getPortContact,
  maxContactTrust,
} from "./contacts";
export type { ContactAction, ContactActionKind, PortContact } from "./contacts";
export {
  abandonContract,
  deliverContract,
  getActiveContract,
  getCompletedContracts,
  getContractBlockReason,
  getPortContracts,
  takeContract,
} from "./contracts";
export { getActivityCost, getTravelCost } from "./costs";
export { getDuelPreview, playDuelRound, startDuel } from "./duels";
export { attuneGift, getGiftPanel, invokeGift } from "./gifts";
export { chartJaya, getJayaStatus, studyJaya } from "./jaya";
export { getSkyStatus, performSkyAction, type SkyActionId } from "./sky";
export {
  getWaterSevenStatus,
  performWaterSevenAction,
  type WaterSevenActionForecast,
  type WaterSevenActionId,
  type WaterSevenStatus,
} from "./water-seven";
export {
  chartLoguetown,
  getGrandLineStatus,
  getRegionalPorts,
  getRegionPassageBlockReason,
} from "./grand-line";
export {
  acquireDrumPose,
  chartLittleGarden,
  getParadiseStatus,
} from "./paradise";
export {
  getCargoLoad,
  getMarketBlockReason,
  getMarketQuotes,
  marketCapacity,
  tradeMarket,
} from "./market";
export { maxJournalEntries } from "./model";
export type { TravelRoute, TravelWeather } from "./navigation";
export {
  foundPirateCrew,
  getPiratePanel,
  isPirateCareer,
  performPirateExpedition,
  recruitPirate,
} from "./piracy";
export { isGameState } from "./validation";
export type {
  ActionCost,
  ActivityForecast,
  ActivityForecastEffect,
  ActivityId,
  ActivePortContract,
  Character,
  GameState,
  GiftId,
  Island,
  JournalEntry,
  MarketGoodId,
  MarketQuote,
  PendingEvent,
  PortContract,
  Stats,
  WaterSevenRefit,
  WorldConfig,
} from "./model";

const workPayVariance = 12;
const eventModifier = { story: -0.07, balanced: 0, survival: 0.1 } as const;
const careers: Partial<
  Record<string, { bonus: Partial<Stats>; description: string }>
> = {
  Cartographe: {
    bonus: { skill: 5 },
    description:
      "Dépense moins d’énergie en mer et apprend davantage en explorant.",
  },
  Marchand: {
    bonus: { coins: 14, reputation: 4 },
    description:
      "Commence avec plus de pièces, gagne un meilleur salaire et accroît sa réputation au marché.",
  },
  Mécanicien: {
    bonus: { skill: 6 },
    description:
      "Commence avec plus de compétence et progresse davantage en travaillant.",
  },
  Médecin: {
    bonus: { health: 8 },
    description:
      "Commence en meilleure santé et récupère davantage en se reposant.",
  },
  Duelliste: {
    bonus: { skill: 8 },
    description:
      "Commence avec plus de compétence et progresse davantage à l’entraînement.",
  },
  Cuisinier: {
    bonus: { morale: 10 },
    description:
      "Commence avec un meilleur moral et le retrouve plus vite en se reposant.",
  },
  Pirate: {
    bonus: { coins: 4 },
    description:
      "Fondez un équipage, entrez à Loguetown et faites monter votre prime auprès de la Marine.",
  },
};

export function describeCareer(name: string) {
  return careers[isPirateCareer(name) ? "Pirate" : name.trim()]?.description;
}

function generateIslands(
  world: WorldConfig,
  pirate: boolean,
): {
  entries: Island[];
  seed: number;
} {
  const available = [...islands];
  const entries = [startingIsland];
  let seed = hashSeed(world.seed);

  for (let count = 0; count < 4; count += 1) {
    const roll = randomStep(seed);
    const [island] = available.splice(
      Math.floor(roll.value * available.length),
      1,
    );
    entries.push(island);
    seed = roll.next;
  }
  if (pirate) entries[entries.length - 1] = loguetown;

  return {
    entries: entries.map((island) => ({
      ...island,
      description: `${island.description} ${climateDetail[world.climate]}`,
    })),
    seed,
  };
}

export function startGame(world: WorldConfig, character: Character): GameState {
  const pirate = isPirateCareer(character.career);
  const archipelago = generateIslands(world, pirate);
  const roll = randomStep(archipelago.seed);
  const stats = changeStats(
    {
      health: world.difficulty === "survival" ? 78 : 90,
      energy: 83,
      morale: 72,
      skill: 12 + Math.floor(roll.value * 5),
      reputation: character.origin === startingIsland.name ? 11 : 6,
      coins: world.difficulty === "story" ? 70 : 44,
    },
    careers[pirate ? "Pirate" : character.career]?.bonus ?? {},
  );

  return {
    world: { ...world },
    character: { ...character },
    day: 1,
    hour: 8,
    stats,
    location: startingIsland.id,
    islands: archipelago.entries,
    visited: [startingIsland.id],
    journal: [
      {
        id: "arrival",
        title: "Arrivée à Port-Écume",
        text: `${character.name} commence son voyage au lever du jour sur le quai marchand.`,
        day: 1,
        hour: 8,
      },
    ],
    pendingEvent: null,
    random: roll.next,
    turn: 0,
  };
}

export function activityBlockReason(
  state: GameState,
  id: ActivityId,
): string | null {
  if (state.pendingEvent)
    return "Prenez d'abord une décision sur l'événement en cours.";
  if (state.stats.health < 12 && id !== "rest" && id !== "trade") {
    return "Santé trop faible. Reposez-vous ou achetez des provisions.";
  }
  return resourceBlock(state, getActivityCost(state, id));
}

export function travelBlockReason(
  state: GameState,
  islandId: string,
  route: TravelRoute = "coastal",
): string | null {
  return getTravelPlan(state, islandId, route).blockReason;
}

function travelEventChance(state: GameState, extra: number): number {
  return (
    (state.world.climate === "harsh" ? 0.38 : 0.22) +
    eventModifier[state.world.difficulty] +
    extra
  );
}

export function getTravelForecast(
  state: GameState,
  islandId: string,
  route: TravelRoute = "coastal",
) {
  const {
    cost,
    effects,
    windDiscount,
    hullProtection,
    weather,
    weatherLabel,
    blockReason,
    encounterModifier,
  } = getTravelPlan(state, islandId, route);
  const patrolChance = getPiratePatrolChance(state);
  return {
    cost,
    windDiscount,
    hullProtection,
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, effects),
    ),
    eventChance:
      patrolChance +
      (1 - patrolChance) * travelEventChance(state, encounterModifier),
    patrolChance,
    weather,
    weatherLabel,
    blockReason,
  };
}

function pending(id: EventId): PendingEvent {
  const { title, text, choices } = events[id];
  return {
    id,
    title,
    text,
    choices: choices.map(({ id: choiceId, label }) => ({
      id: choiceId,
      label,
    })),
  };
}

function ordinaryEncounterPool(climate: WorldConfig["climate"]): EventId[] {
  const pool: EventId[] = ["wreck", "surveyor", "festival"];
  if (climate !== "temperate") pool.push("squall");
  if (climate === "harsh") pool.push("squall");
  return pool;
}

function encounter(
  state: GameState,
  chance: number,
  localPool?: readonly EventId[],
): GameState {
  const check = randomStep(state.random);
  if (check.value >= chance) {
    return { ...state, random: check.next };
  }

  const selection = randomStep(check.next);
  const pool = localPool ?? ordinaryEncounterPool(state.world.climate);
  const previous = state.journal.find(({ title }) =>
    pool.some((eventId) => events[eventId].title === title),
  );
  const available = previous
    ? pool.filter((eventId) => events[eventId].title !== previous.title)
    : pool;
  const id = available[Math.floor(selection.value * available.length)];
  return { ...state, random: selection.next, pendingEvent: pending(id) };
}

function travelEncounter(state: GameState, chance: number): GameState {
  const patrolChance = getPiratePatrolChance(state);
  if (patrolChance === 0) return encounter(state, chance);

  const check = randomStep(state.random);
  const next = { ...state, random: check.next };
  if (check.value < patrolChance) {
    return { ...next, pendingEvent: pending("marine-patrol") };
  }
  return encounter(next, chance);
}

export function crossReverseMountain(state: GameState): GameState {
  const arrived = enterGrandLine(state);
  return arrived === state
    ? state
    : travelEncounter(arrived, travelEventChance(state, 0));
}

function activityEffects(
  state: GameState,
  id: ActivityId,
  workPayBonus = 0,
): Partial<Stats> {
  const effects = { ...activities[id].effects };
  const { career } = state.character;

  if (id === "work") {
    effects.coins =
      (effects.coins ?? 0) + workPayBonus + Math.floor(state.stats.skill / 15);
    if (career === "Marchand") effects.coins += 8;
    if (career === "Mécanicien") effects.skill = 3;
  }
  if (id === "train" && career === "Duelliste") effects.skill = 11;
  if (id === "explore" && career === "Cartographe") effects.skill = 5;
  if (id === "trade" && career === "Marchand") effects.reputation = 8;
  if (id === "rest" && career === "Cuisinier") effects.morale = 14;
  if (id === "rest" && career === "Médecin") effects.health = 24;
  if (id === "explore" && state.powers?.fruit === "lien")
    effects.skill = (effects.skill ?? 0) + fruitExploreBonus;
  if (id === "rest" && state.powers?.fruit === "pelage")
    effects.health = (effects.health ?? 0) + fruitRestBonus;
  return effects;
}

function activityEventChance(state: GameState, id: ActivityId): number {
  if (id === "rest" || id === "trade") return 0;
  if (id === "explore") return 1;
  return 0.12 + eventModifier[state.world.difficulty];
}

export function getActivityForecast(
  state: GameState,
  id: ActivityId,
): ActivityForecast {
  const cost = getActivityCost(state, id);
  const minimum = statsAfterCost(state.stats, cost, activityEffects(state, id));
  const maximum =
    id === "work"
      ? statsAfterCost(
          state.stats,
          cost,
          activityEffects(state, id, workPayVariance - 1),
        )
      : minimum;

  return {
    effects: statForecast(state.stats, minimum, maximum),
    eventChance: activityEventChance(state, id),
  };
}

export function performActivity(state: GameState, id: ActivityId): GameState {
  if (!Object.hasOwn(activities, id) || activityBlockReason(state, id))
    return state;

  const activity = activities[id];
  const cost = getActivityCost(state, id);
  const roll = id === "work" ? randomStep(state.random) : null;
  const effects = activityEffects(
    state,
    id,
    roll ? Math.floor(roll.value * workPayVariance) : 0,
  );
  const fruitNote = getActivityFruitNote(state, id);
  const text = localActivityText[state.location]?.[id] ?? activity.text;
  const next = advanceTurn(
    awardCareerPractice({ ...state, random: roll?.next ?? state.random }, id),
    cost,
    effects,
    activity.title,
    fruitNote ? `${text} ${fruitNote}` : text,
  );
  const eventChance = activityEventChance(state, id);
  return eventChance === 0
    ? next
    : encounter(next, eventChance, localActivityEvents[state.location]);
}

export function travel(
  state: GameState,
  islandId: string,
  route: TravelRoute = "coastal",
): GameState {
  const {
    island,
    discovered,
    cost,
    effects,
    blockReason,
    encounterModifier,
    journalSuffix,
    windDiscount,
  } = getTravelPlan(state, islandId, route);
  if (!island || blockReason) return state;

  const departure = windDiscount > 0 ? consumeWindGift(state) : state;
  const windNote =
    windDiscount > 0 ? " Le Souffle des alizés allège la traversée." : "";
  const next = {
    ...departure,
    location: islandId,
    visited: discovered ? [...state.visited, islandId] : state.visited,
  };
  return travelEncounter(
    advanceTurn(
      discovered ? awardCareerPractice(next, "first-visit") : next,
      cost,
      effects,
      travelJournalTitle(island.name),
      island.description + journalSuffix + windNote,
    ),
    travelEventChance(state, encounterModifier),
  );
}

function narrativeChoice(state: GameState, eventId: EventId, choiceId: string) {
  const choice = events[eventId].choices.find(({ id }) => id === choiceId);
  const fruit = state.powers?.fruit;
  if (!choice || !fruit) return choice;
  const { event, action, label, result, effects } = fruitEncounters[fruit];
  if (eventId === event && choiceId === action)
    return { id: choiceId, label, result, effects };
  if (eventId !== "wreck" || choiceId !== "rescue") return choice;

  return {
    ...choice,
    label: "Lancer une ligne depuis le navire",
    result:
      "Votre fruit vous empêche de nager. Vous hissez les naufragés à la force des bras avec la ligne de secours.",
    effects: {
      ...choice.effects,
      energy: (choice.effects.energy ?? 0) - fruitSeaPenalty,
    },
  };
}

export function getEventChoiceLabel(
  state: GameState,
  choice: { id: string; label: string },
) {
  const pending = state.pendingEvent;
  return pending && !isDuelEvent(pending)
    ? (narrativeChoice(state, pending.id, choice.id)?.label ?? choice.label)
    : choice.label;
}

export function getEventChoiceForecast(state: GameState, choiceId: string) {
  const pending = state.pendingEvent;
  if (!pending) return [];
  if (isDuelEvent(pending)) {
    const action = getDuelPreview(state).active?.actions.find(
      ({ id }) => id === choiceId,
    );
    return action?.effects ?? [];
  }
  const choice = narrativeChoice(state, pending.id, choiceId);
  return choice
    ? statForecast(state.stats, changeStats(state.stats, choice.effects))
    : [];
}

export function resolveEvent(state: GameState, choiceId: string): GameState {
  if (!state.pendingEvent) return state;
  if (isDuelEvent(state.pendingEvent)) return playDuelRound(state, choiceId);
  const event = events[state.pendingEvent.id];
  const choice = narrativeChoice(state, state.pendingEvent.id, choiceId);
  if (!choice) return state;

  return advanceTurn(
    { ...state, pendingEvent: null },
    { hours: hoursFor(state, 1), energy: 0, coins: 0 },
    choice.effects,
    event.title,
    choice.result,
  );
}
