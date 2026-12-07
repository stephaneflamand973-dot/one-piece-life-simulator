import {
  activities,
  climateDetail,
  events,
  islands,
  startingIsland,
} from "./content";
import type {
  ActionCost,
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
import { maxCoins, maxJournalEntries, statNames } from "./model";
import { hashSeed, randomStep } from "./random";

export { maxJournalEntries } from "./model";
export { isGameState } from "./validation";
export type {
  ActionCost,
  ActivityForecast,
  ActivityForecastEffect,
  ActivityId,
  Character,
  GameState,
  Island,
  JournalEntry,
  PendingEvent,
  Stats,
  WorldConfig,
} from "./model";

const workPayVariance = 12;
const energyModifier = { story: -4, balanced: 0, survival: 5 } as const;
const eventModifier = { story: -0.07, balanced: 0, survival: 0.1 } as const;
const paceMultiplier = { slow: 0.75, normal: 1, fast: 1.5 } as const;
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
};

export function describeCareer(name: string) {
  return careers[name.trim()]?.description;
}

function changeStats(stats: Stats, effects: Partial<Stats>): Stats {
  const next = { ...stats };
  for (const key of Object.keys(statNames) as (keyof Stats)[]) {
    next[key] = Math.max(
      0,
      Math.min(
        key === "coins" ? maxCoins : 100,
        stats[key] + (effects[key] ?? 0),
      ),
    );
  }
  return next;
}

function generateIslands(world: WorldConfig): {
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

  return {
    entries: entries.map((island) => ({
      ...island,
      description: `${island.description} ${climateDetail[world.climate]}`,
    })),
    seed,
  };
}

export function startGame(world: WorldConfig, character: Character): GameState {
  const archipelago = generateIslands(world);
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
    careers[character.career]?.bonus ?? {},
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

function hoursFor(state: GameState, base: number): number {
  return Math.max(1, Math.round(base * paceMultiplier[state.world.pace]));
}

export function getActivityCost(state: GameState, id: ActivityId): ActionCost {
  const activity = activities[id];
  const exposure = id === "explore" && state.world.climate === "harsh" ? 4 : 0;
  return {
    hours: hoursFor(state, activity.hours),
    energy:
      activity.energy === 0
        ? 0
        : activity.energy + energyModifier[state.world.difficulty] + exposure,
    coins: activity.coins,
  };
}

export function getTravelCost(state: GameState): ActionCost {
  const weather = state.world.climate === "harsh" ? 5 : 0;
  const experience = state.character.career === "Cartographe" ? 3 : 0;
  return {
    hours: hoursFor(state, 5 + (weather ? 1 : 0)),
    energy: 16 + energyModifier[state.world.difficulty] + weather - experience,
    coins: 10 + weather,
  };
}

function resourceBlock(state: GameState, cost: ActionCost): string | null {
  if (state.stats.energy < cost.energy)
    return "Énergie insuffisante. Prenez du repos.";
  if (state.stats.coins < cost.coins)
    return "Pièces insuffisantes. Travaillez au quai.";
  return null;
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
): string | null {
  if (!state.islands.some(({ id }) => id === islandId))
    return "Cette île ne figure pas sur la carte.";
  if (state.location === islandId) return "Vous êtes déjà sur cette île.";
  if (state.pendingEvent)
    return "Prenez d'abord une décision sur l'événement en cours.";
  if (state.stats.health < 12)
    return "Santé trop faible pour voyager. Prenez du repos.";
  return resourceBlock(state, getTravelCost(state));
}

function statChanges(previous: Stats, current: Stats): string {
  const changes = [];
  for (const key of Object.keys(statNames) as (keyof Stats)[]) {
    const delta = current[key] - previous[key];
    if (delta !== 0)
      changes.push(
        `${delta > 0 ? "+" : "−"}${Math.abs(delta)} ${statNames[key]}`,
      );
  }
  return changes.length ? ` Bilan · ${changes.join(" · ")}.` : "";
}

function statsAfterCost(
  stats: Stats,
  cost: ActionCost,
  effects: Partial<Stats>,
): Stats {
  return changeStats(stats, {
    ...effects,
    energy: (effects.energy ?? 0) - cost.energy,
    coins: (effects.coins ?? 0) - cost.coins,
  });
}

function advanceTurn(
  state: GameState,
  cost: ActionCost,
  effects: Partial<Stats>,
  title: string,
  text: string,
): GameState {
  const stats = statsAfterCost(state.stats, cost, effects);
  const hour = (state.hour + cost.hours) % 24;
  const day = Math.min(
    Number.MAX_SAFE_INTEGER,
    state.day + Math.floor((state.hour + cost.hours) / 24),
  );
  const turn = Math.min(Number.MAX_SAFE_INTEGER, state.turn + 1);
  const entry = {
    id: `turn-${turn}`,
    title,
    text: text + statChanges(state.stats, stats),
    day,
    hour,
  };
  return {
    ...state,
    stats,
    turn,
    day,
    hour,
    journal: [entry, ...state.journal.slice(0, maxJournalEntries - 1)],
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

function encounter(state: GameState, chance: number): GameState {
  const check = randomStep(state.random);
  if (check.value >= chance) {
    return { ...state, random: check.next };
  }

  const selection = randomStep(check.next);
  const pool: EventId[] = ["wreck", "surveyor", "festival"];
  if (state.world.climate !== "temperate") pool.push("squall");
  if (state.world.climate === "harsh") pool.push("squall");
  const previous = state.journal.find(({ title }) =>
    pool.some((eventId) => events[eventId].title === title),
  );
  const available = previous
    ? pool.filter((eventId) => events[eventId].title !== previous.title)
    : pool;
  const id = available[Math.floor(selection.value * available.length)];
  return { ...state, random: selection.next, pendingEvent: pending(id) };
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

function statForecast(previous: Stats, minimum: Stats, maximum = minimum) {
  const effects: ActivityForecast["effects"] = [];
  for (const stat of Object.keys(statNames) as (keyof Stats)[]) {
    const min = minimum[stat] - previous[stat];
    const max = maximum[stat] - previous[stat];
    if (min !== 0 || max !== 0) effects.push({ stat, min, max });
  }
  return effects;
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
  const next = advanceTurn(
    { ...state, random: roll?.next ?? state.random },
    cost,
    effects,
    activity.title,
    activity.text,
  );
  const eventChance = activityEventChance(state, id);
  return eventChance === 0 ? next : encounter(next, eventChance);
}

export function travel(state: GameState, islandId: string): GameState {
  const island = state.islands.find(({ id }) => id === islandId);
  if (!island || travelBlockReason(state, islandId)) return state;

  const discovered = !state.visited.includes(islandId);
  const cost = getTravelCost(state);
  return encounter(
    advanceTurn(
      {
        ...state,
        location: islandId,
        visited: discovered ? [...state.visited, islandId] : state.visited,
      },
      cost,
      discovered ? { morale: 7, reputation: 2 } : { morale: 2 },
      `Traversée vers ${island.name}`,
      island.description,
    ),
    (state.world.climate === "harsh" ? 0.38 : 0.22) +
      eventModifier[state.world.difficulty],
  );
}

export function getEventChoiceForecast(state: GameState, choiceId: string) {
  const choice = state.pendingEvent
    ? events[state.pendingEvent.id].choices.find(({ id }) => id === choiceId)
    : undefined;
  return choice
    ? statForecast(state.stats, changeStats(state.stats, choice.effects))
    : [];
}

export function resolveEvent(state: GameState, choiceId: string): GameState {
  if (!state.pendingEvent) return state;
  const event = events[state.pendingEvent.id];
  const choice = event.choices.find(({ id }) => id === choiceId);
  if (!choice) return state;

  return advanceTurn(
    { ...state, pendingEvent: null },
    { hours: hoursFor(state, 1), energy: 0, coins: 0 },
    choice.effects,
    event.title,
    choice.result,
  );
}
