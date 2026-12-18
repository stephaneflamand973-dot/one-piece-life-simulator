import { describe, expect, it } from "vitest";
import {
  getActivityCost,
  getActivityForecast,
  getDuelPreview,
  getEventChoiceForecast,
  getEventChoiceLabel,
  performActivity,
  playDuelRound,
  resolveEvent,
  startDuel,
  startGame,
  type GameState,
} from ".";
import { events } from "./content";

const start = startGame(
  {
    seed: "Grand-Line-Voile",
    climate: "temperate",
    difficulty: "balanced",
    pace: "normal",
  },
  {
    name: "Jade",
    age: 24,
    pronouns: "elle",
    origin: "Port-Écume",
    career: "Cartographe",
    temperament: "",
    ambition: "",
    appearance: "",
  },
);

describe("les pouvoirs dans les actions du carnet", () => {
  it.each([
    ["lien", "explore", "skill", 4],
    ["pelage", "rest", "health", 4],
    ["brume", "work", "energy", 4],
  ] as const)(
    "applique le fruit %s à %s et l’annonce",
    (fruit, activity, stat, bonus) => {
      const base = { ...start, stats: { ...start.stats, health: 65 } };
      const powered = { ...base, powers: { fruit } };
      const effect = (state: GameState) =>
        getActivityForecast(state, activity).effects.find(
          (item) => item.stat === stat,
        )?.min ?? 0;
      expect(effect(powered) - effect(base)).toBe(bonus);
      const result = performActivity(powered, activity);
      expect(result.stats[stat] - base.stats[stat]).toBe(effect(powered));
      expect(
        result.stats[stat] - performActivity(base, activity).stats[stat],
      ).toBe(bonus);
      expect(result.random).toBe(performActivity(base, activity).random);
      if (fruit === "brume")
        expect(getActivityCost(powered, activity).energy).toBe(18);
    },
  );

  it("propose un sauvetage depuis le navire au porteur, avec un coût visible et plafonné", () => {
    const pending = { id: "wreck", ...events.wreck } as const;
    const ordinary = { ...start, pendingEvent: pending };
    const user = { ...ordinary, powers: { fruit: "lien" } } satisfies GameState;
    const rescue = pending.choices[0];
    expect(getEventChoiceLabel(ordinary, rescue)).toBe(rescue.label);
    expect(getEventChoiceLabel(user, rescue)).toBe(
      "Lancer une ligne depuis le navire",
    );
    const delta = (state: GameState) =>
      getEventChoiceForecast(state, rescue.id).find(
        ({ stat }) => stat === "energy",
      )?.min;
    expect(delta(ordinary)).toBe(-9);
    expect(delta(user)).toBe(-17);
    const resolved = resolveEvent(user, rescue.id);
    expect(resolved.stats.energy).toBe(user.stats.energy - 17);
    expect(resolved.journal[0].text).toContain("empêche de nager");
    expect(resolveEvent(ordinary, "warn").stats).toEqual(
      resolveEvent(user, "warn").stats,
    );
    const tired = { ...user, stats: { ...user.stats, energy: 2 } };
    expect(delta(tired)).toBe(-2);
    expect(resolveEvent(tired, rescue.id).stats.energy).toBe(0);
  });

  it.each([
    [
      "lien",
      "water-seven-laguna",
      "winch",
      "Nouer les amarres à distance",
      { energy: -4, coins: 16 },
    ],
    [
      "pelage",
      "water-seven-yagara",
      "shortcut",
      "Passer sous les ponts en marmotte",
      { energy: -1, skill: 3, coins: 10 },
    ],
    [
      "brume",
      "water-seven-train",
      "sort",
      "Inspecter le fourgon en brume",
      { skill: 4, coins: 12 },
    ],
  ] as const)(
    "le fruit %s transforme une décision de %s, sans modifier l’autre choix",
    (fruit, id, action, label, expected) => {
      const { title, text, choices } = events[id];
      const pendingEvent = {
        id,
        title,
        text,
        choices: choices.map(({ id, label }) => ({ id, label })),
      };
      const base = { ...start, pendingEvent };
      const powered = { ...base, powers: { fruit } };
      const target = choices.find((c) => c.id === action)!;
      const other = choices.find((c) => c.id !== action)!;
      expect(getEventChoiceLabel(powered, target)).toBe(label);
      expect(getEventChoiceLabel(base, target)).toBe(target.label);
      expect(getEventChoiceLabel(powered, other)).toBe(other.label);
      expect(resolveEvent(powered, other.id).stats).toEqual(
        resolveEvent(base, other.id).stats,
      );
      const forecast = getEventChoiceForecast(powered, action);
      expect(Object.fromEntries(forecast.map((f) => [f.stat, f.min]))).toEqual(
        expected,
      );
      const next = resolveEvent(powered, action);
      for (const { stat, min, max } of forecast) {
        expect(next.stats[stat] - powered.stats[stat]).toBe(min);
        expect(max).toBe(min);
      }
      expect(powered.pendingEvent.choices.map((c) => c.label)).toEqual(
        choices.map((c) => c.label),
      );
    },
  );

  it.each([
    ["story", 1],
    ["balanced", 5],
    ["survival", 10],
  ] as const)(
    "ouvre le duel dès que l’observation permet une feinte en mode %s",
    (difficulty, energy) => {
      const ready: GameState = {
        ...start,
        world: { ...start.world, difficulty },
        stats: { ...start.stats, energy },
        powers: { haki: { level: 1, lastTrainingDay: 1 } },
      };
      const tired = { ...ready, stats: { ...ready.stats, energy: energy - 1 } };
      expect(startDuel(tired)).toBe(tired);
      expect(getDuelPreview(ready).start.blockReason).toBeNull();
      const duel = startDuel(ready);
      expect(playDuelRound(duel, "guard")).toBe(duel);
      expect(playDuelRound(duel, "feint").stats.energy).toBe(0);
    },
  );

  it.each([
    [1, "balanced", 5, 6],
    [2, "balanced", 5, 3],
    [2, "story", 1, 0],
    [2, "survival", 10, 8],
  ] as const)(
    "applique le Haki de niveau %s dans un duel en difficulté %s",
    (level, difficulty, feint, guard) => {
      const state = startDuel({
        ...start,
        world: { ...start.world, difficulty },
        powers: { haki: { level, lastTrainingDay: 1 } },
      });
      const actions = getDuelPreview(state).active?.actions;
      expect(actions?.find(({ id }) => id === "feint")?.cost.energy).toBe(
        feint,
      );
      expect(actions?.find(({ id }) => id === "guard")?.cost.energy).toBe(
        guard,
      );
      expect(playDuelRound(state, "feint").stats.energy).toBe(
        state.stats.energy - feint,
      );
      expect(playDuelRound(state, "guard").stats.energy).toBe(
        state.stats.energy - guard,
      );
      expect(playDuelRound(state, "withdraw").stats.energy).toBe(
        state.stats.energy,
      );
    },
  );
});
