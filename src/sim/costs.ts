import { activities, drumIsland } from "./content";
import type { ActionCost, ActivityId, GameState } from "./model";
import { fruitWorkSaving } from "./powerEffects";

const energyModifier = { story: -4, balanced: 0, survival: 5 } as const;
const paceMultiplier = { slow: 0.75, normal: 1, fast: 1.5 } as const;
export const riggingSaving = 4;
export const hullResistance = 4;

export function hoursFor(state: GameState, base: number): number {
  return Math.max(1, Math.round(base * paceMultiplier[state.world.pace]));
}

export function energyFor(state: GameState, base: number): number {
  return base === 0 ? 0 : base + energyModifier[state.world.difficulty];
}

export function resourceBlock(
  state: GameState,
  cost: ActionCost,
): string | null {
  if (state.stats.energy < cost.energy)
    return "Énergie insuffisante. Prenez du repos.";
  if (state.stats.coins < cost.coins)
    return "Pièces insuffisantes. Travaillez au quai.";
  return null;
}

export function getActivityCost(state: GameState, id: ActivityId): ActionCost {
  const activity = activities[id];
  const exposure =
    id === "explore"
      ? (state.world.climate === "harsh" ? 4 : 0) +
        (state.location === drumIsland.id ? 4 : 0)
      : 0;
  const fruitSaving =
    id === "work" && state.powers?.fruit === "brume" ? fruitWorkSaving : 0;
  return {
    hours: hoursFor(state, activity.hours),
    energy: Math.max(
      0,
      energyFor(state, activity.energy) + exposure - fruitSaving,
    ),
    coins: activity.coins,
  };
}

export function getTravelCost(state: GameState): ActionCost {
  const weather = state.world.climate === "harsh" ? 5 : 0;
  const experience = state.character.career === "Cartographe" ? 3 : 0;
  const rigging =
    state.grandLine?.waterSevenRefit === "rigging" ? riggingSaving : 0;
  return {
    hours: hoursFor(state, 5 + (weather ? 1 : 0)),
    energy: Math.max(0, energyFor(state, 16 + weather - experience) - rigging),
    coins: 10 + weather,
  };
}
