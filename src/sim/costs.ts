import { activities } from "./content";
import type { ActionCost, ActivityId, GameState } from "./model";

const energyModifier = { story: -4, balanced: 0, survival: 5 } as const;
const paceMultiplier = { slow: 0.75, normal: 1, fast: 1.5 } as const;

export function hoursFor(state: GameState, base: number): number {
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
