import { describe, expect, it } from "vitest";
import {
  getActivityForecast,
  getActivityCost,
  performActivity,
  startGame,
  travel,
  type ActivityId,
  type Character,
  type WorldConfig,
} from ".";
import { drumIsland } from "./content";

const world: WorldConfig = {
  seed: "atlas-52",
  climate: "harsh",
  difficulty: "survival",
  pace: "fast",
};
const character: Character = {
  name: "Sol Marin",
  age: 24,
  pronouns: "iel",
  origin: "Port-Écume",
  career: "Cartographe",
  temperament: "Curieux",
  ambition: "Tracer de nouvelles routes",
  appearance: "Un manteau indigo.",
};

describe("prévision d'activité", () => {
  it("ajoute le froid de Drum à l’effort d’exploration du climat choisi", () => {
    const port = startGame(world, character);
    const winter = { ...port, location: drumIsland.id };
    expect(getActivityCost(winter, "explore").energy).toBe(
      getActivityCost(port, "explore").energy + 4,
    );
    expect(getActivityCost(winter, "train")).toEqual(
      getActivityCost(port, "train"),
    );
  });
  it("montre la fourchette d'un salaire sans avancer le tirage ni révéler le gain exact", () => {
    const start = startGame(world, { ...character, career: "Marchand" });
    const state = { ...start, stats: { ...start.stats, skill: 45 } };
    const original = JSON.stringify(state);

    const forecast = getActivityForecast(state, "work");
    expect(forecast).toEqual({
      effects: [
        { stat: "energy", min: -27, max: -27 },
        { stat: "morale", min: -3, max: -3 },
        { stat: "skill", min: 1, max: 1 },
        { stat: "reputation", min: 2, max: 2 },
        { stat: "coins", min: 29, max: 40 },
      ],
      eventChance: 0.22,
    });

    expect(getActivityForecast({ ...state, random: 0 }, "work")).toEqual(
      forecast,
    );
    expect(JSON.stringify(state)).toBe(original);
    const actualPayout =
      performActivity(state, "work").stats.coins - state.stats.coins;
    expect(actualPayout).toBeGreaterThanOrEqual(29);
    expect(actualPayout).toBeLessThanOrEqual(40);
    expect(
      getActivityForecast(
        { ...state, stats: { ...state.stats, coins: 999_965 } },
        "work",
      ).effects.at(-1),
    ).toEqual({ stat: "coins", min: 29, max: 35 });
  });

  it("plafonne les gains au maximum de chaque statistique", () => {
    const start = startGame(world, { ...character, career: "Médecin" });
    const state = {
      ...start,
      stats: { ...start.stats, health: 80, energy: 93, morale: 100 },
    };

    expect(getActivityForecast(state, "rest")).toEqual({
      effects: [
        { stat: "health", min: 20, max: 20 },
        { stat: "energy", min: 7, max: 7 },
      ],
      eventChance: 0,
    });
    const rested = performActivity(state, "rest");
    expect(getActivityForecast(rested, "rest").effects).toEqual([]);
  });

  it("inclut les aptitudes, le climat et la probabilité avant les conséquences d'un événement", () => {
    const state = startGame(world, character);
    expect(getActivityForecast(state, "explore")).toEqual({
      effects: [
        { stat: "health", min: -3, max: -3 },
        { stat: "energy", min: -33, max: -33 },
        { stat: "morale", min: 4, max: 4 },
        { stat: "skill", min: 5, max: 5 },
        { stat: "reputation", min: 2, max: 2 },
      ],
      eventChance: 1,
    });
    const story = startGame({ ...world, difficulty: "story" }, character);
    expect(getActivityForecast(story, "train").eventChance).toBeCloseTo(0.05);
    expect(getActivityForecast(story, "explore").eventChance).toBe(1);
    expect(getActivityForecast(story, "trade").eventChance).toBe(0);
  });

  it("respecte les prévisions pour une suite de ports et de profils", () => {
    const actions = [
      "work",
      "train",
      "explore",
      "rest",
      "trade",
    ] satisfies ActivityId[];
    for (const career of [
      "Cartographe",
      "Mécanicien",
      "Marchand",
      "Duelliste",
      "Cuisinier",
      "Médecin",
    ]) {
      const start = startGame(world, { ...character, career });
      const destination = travel(start, start.islands[1].id);
      for (const state of [start, { ...destination, pendingEvent: null }]) {
        for (const action of actions) {
          const forecast = getActivityForecast(state, action);
          const actual = performActivity(state, action);
          for (const { stat, min, max } of forecast.effects) {
            const delta = actual.stats[stat] - state.stats[stat];
            expect(delta).toBeGreaterThanOrEqual(min);
            expect(delta).toBeLessThanOrEqual(max);
          }
        }
      }
    }
  });
});
