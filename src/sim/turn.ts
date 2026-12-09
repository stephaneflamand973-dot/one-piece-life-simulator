import { maxCoins, maxJournalEntries, statNames } from "./model";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  Stats,
} from "./model";

export function portClock(day: number, hour: number): number {
  return (day - 1) * 24 + hour;
}

export function changeStats(stats: Stats, effects: Partial<Stats>): Stats {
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

export function statsAfterCost(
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

export function advanceTurn(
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
export function statForecast(
  previous: Stats,
  minimum: Stats,
  maximum = minimum,
) {
  const effects: ActivityForecastEffect[] = [];
  for (const stat of Object.keys(statNames) as (keyof Stats)[]) {
    const min = minimum[stat] - previous[stat];
    const max = maximum[stat] - previous[stat];
    if (min !== 0 || max !== 0) effects.push({ stat, min, max });
  }
  return effects;
}
