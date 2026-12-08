import { describe, expect, it } from "vitest";
import {
  attuneGift,
  getTravelCost,
  getTravelForecast,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  travel,
  travelBlockReason,
  type GameState,
  type WorldConfig,
} from ".";

const port = "port-ecume";
const harbor = "relais-souffle";
const mills = "moulins-gris";

function begin(world: Partial<WorldConfig> = {}) {
  return startGame(
    {
      seed: "AUBE-271",
      climate: "temperate",
      difficulty: "balanced",
      pace: "normal",
      ...world,
    },
    {
      name: "Jade",
      age: 24,
      pronouns: "elle",
      origin: "Port-Écume",
      career: "Cartographe",
      temperament: "Curieuse",
      ambition: "Dessiner les côtes",
      appearance: "Une veste bleue",
    },
  );
}

describe("prévision de navigation", () => {
  it("reproduit la météo de la route pour toute la journée et la recalcule au lendemain", () => {
    const state = begin();
    const weather = (current: GameState, target = mills) =>
      getTravelForecast(current, target, "offshore").weather;

    expect(weather(state)).toBe("swell");
    expect(weather(begin())).toBe("swell");
    expect(weather({ ...state, random: 0, hour: 23 })).toBe("swell");
    expect(weather(state, harbor)).toBe("fair");
    const harsh = begin({ climate: "harsh" });
    expect(weather(harsh, harbor)).toBe("fair");
    expect(weather({ ...harsh, location: harbor }, port)).toBe("swell");

    const tomorrow = performActivity(
      performActivity(performActivity(state, "rest"), "rest"),
      "rest",
    );
    expect(tomorrow.day).toBe(2);
    expect(weather(tomorrow)).toBe("fair");
    expect(weather(harsh)).toBe("gale");
  });

  it("prévoit les coûts, pertes de santé et chances d’événement applicables à chaque météo", () => {
    const state = begin();
    const coast = getTravelForecast(state, mills);
    const windy = getTravelForecast(state, harbor, "offshore");
    const swell = getTravelForecast(state, mills, "offshore");
    const harder = begin({
      climate: "harsh",
      difficulty: "survival",
      pace: "fast",
    });
    const gale = getTravelForecast(harder, mills, "offshore");

    expect(coast.cost).toEqual({ hours: 5, energy: 13, coins: 10 });
    expect(coast.eventChance).toBeCloseTo(0.22);
    expect(windy.cost).toEqual({ hours: 3, energy: 17, coins: 10 });
    expect(windy.effects.some(({ stat }) => stat === "health")).toBe(false);
    expect(windy.eventChance).toBeCloseTo(coast.eventChance);
    expect(swell.cost).toEqual({ hours: 4, energy: 20, coins: 10 });
    expect(swell.effects).toContainEqual({ stat: "health", min: -4, max: -4 });
    expect(swell.eventChance).toBeCloseTo(0.32);
    expect(gale.cost).toEqual({ hours: 7, energy: 33, coins: 15 });
    expect(gale.effects).toContainEqual({ stat: "health", min: -8, max: -8 });
    expect(gale.eventChance).toBeCloseTo(0.68);
  });

  it("limite les effets prévus aux variations réelles des statistiques", () => {
    const initial = begin({ climate: "harsh" });
    const state = {
      ...initial,
      stats: { ...initial.stats, morale: 98, reputation: 99 },
    };
    const forecast = getTravelForecast(state, mills, "offshore");
    const arrived = travel(state, mills, "offshore");

    expect(forecast.effects).toContainEqual({ stat: "morale", min: 2, max: 2 });
    expect(forecast.effects).toContainEqual({
      stat: "reputation",
      min: 1,
      max: 1,
    });
    for (const { stat, min, max } of forecast.effects) {
      const change = arrived.stats[stat] - state.stats[stat];
      expect(change).toBe(min);
      expect(change).toBe(max);
    }
  });

  it("donne les blocages propres à chaque route avant tout changement d’état", () => {
    const initial = begin({ climate: "harsh" });
    const state = {
      ...initial,
      stats: { ...initial.stats, energy: getTravelCost(initial).energy },
    };
    expect(travelBlockReason(state, mills)).toBeNull();
    const forecast = getTravelForecast(state, mills, "offshore");
    expect(forecast.blockReason).toMatch(/Énergie insuffisante/);
    expect(travelBlockReason(state, mills, "offshore")).toBe(
      forecast.blockReason,
    );
    expect(travel(state, mills, "offshore")).toBe(state);
    expect(travel(state, mills).location).toBe(mills);

    const recovering = { ...initial, stats: { ...initial.stats, health: 11 } };
    expect(travelBlockReason(recovering, mills, "offshore")).toMatch(
      /Santé trop faible/,
    );
    expect(travel(recovering, mills, "offshore")).toBe(recovering);
    const pending = performActivity(initial, "explore");
    expect(travelBlockReason(pending, mills, "offshore")).toMatch(/événement/);
    expect(travel(pending, mills, "offshore")).toBe(pending);
    expect(travel(initial, port, "offshore")).toBe(initial);
    expect(travel(initial, "unknown", "offshore")).toBe(initial);
  });
});

describe("choix de navigation", () => {
  it("conserve le passage côtier comme trajet habituel, sans effet des rafales au large", () => {
    const state = begin({ climate: "harsh" });
    const destination = state.islands.find(({ id }) => id === mills)!;
    const coast = travel(state, mills);
    expect(travel(state, mills, "coastal")).toEqual(coast);
    expect(getTravelForecast(state, mills).weather).toBe("gale");
    expect(coast.location).toBe(mills);
    expect(coast.hour).toBe(14);
    expect(coast.stats.health).toBe(state.stats.health);
    expect(coast.journal[0]).toMatchObject({
      title: `Traversée vers ${destination.name}`,
      text: `${destination.description} Bilan · −18 énergie · +7 moral · +2 réputation · −15 pièces.`,
    });
  });

  it("applique le passage au large au calendrier et conserve découverte, pratique et journal dans la sauvegarde", () => {
    const state = begin({ climate: "harsh", difficulty: "survival" });
    const departure = { ...state, hour: 21 };
    const arrived = travel(departure, mills, "offshore");
    expect(arrived).toMatchObject({
      day: 2,
      hour: 2,
      location: mills,
      visited: [port, mills],
      careerPractice: 1,
      stats: { health: 70, energy: 50, coins: 29 },
    });
    expect(arrived.journal[0].text).toMatch(
      /Passage au large.*Rafales.*−8 santé/,
    );
    expect(isGameState(JSON.parse(JSON.stringify(arrived)))).toBe(true);
    expect(travel(departure, mills, "offshore")).toEqual(arrived);
  });

  it("applique le risque de rencontre supplémentaire annoncé en cas de rafales", () => {
    const state = {
      ...begin({ climate: "harsh", difficulty: "survival" }),
      random: 1,
    };
    expect(getTravelForecast(state, mills).eventChance).toBeCloseTo(0.48);
    expect(getTravelForecast(state, mills, "offshore").eventChance).toBeCloseTo(
      0.68,
    );
    expect(travel(state, mills).pendingEvent).toBeNull();
    expect(travel(state, mills, "offshore").pendingEvent).not.toBeNull();
  });
});

describe("Souffle des alizés en mer", () => {
  function atSecondPort() {
    const arrived = travel(begin(), harbor);
    const choice = arrived.pendingEvent?.choices.at(-1);
    return choice ? resolveEvent(arrived, choice.id) : arrived;
  }

  it("réduit le coût des deux routes et ne se dépense qu’au premier départ de la journée", () => {
    const visited = atSecondPort();
    const attuned = attuneGift(visited, "winds");
    for (const route of ["coastal", "offshore"] as const) {
      const base = getTravelForecast(visited, port, route);
      const reduced = getTravelForecast(attuned, port, route);
      expect(reduced.windDiscount).toBe(8);
      expect(reduced.cost).toEqual({
        ...base.cost,
        energy: base.cost.energy - 8,
      });
      expect(reduced.eventChance).toBe(base.eventChance);
    }

    const offshore = getTravelForecast(attuned, port, "offshore");
    const arrived = travel(attuned, port, "offshore");
    expect(arrived.day).toBe(attuned.day);
    expect(arrived.stats.energy).toBe(
      attuned.stats.energy - offshore.cost.energy,
    );
    expect(arrived.gift?.usedOnDay).toBe(attuned.day);
    expect(arrived.journal[0].text).toContain("Souffle des alizés");
    expect(getTravelForecast(arrived, harbor).windDiscount).toBe(0);
    expect(getTravelForecast(arrived, harbor).cost).toEqual(
      getTravelCost(arrived),
    );
    expect(isGameState(JSON.parse(JSON.stringify(arrived)))).toBe(true);
  });

  it("ne consomme rien sans départ et compte le jour de départ lors d’une arrivée après minuit", () => {
    const attuned = attuneGift(atSecondPort(), "winds");
    const exhausted = { ...attuned, stats: { ...attuned.stats, energy: 0 } };
    expect(travel(exhausted, port)).toBe(exhausted);
    expect(travel(attuned, "unknown")).toBe(attuned);
    const leavingAtNight = { ...attuned, hour: 23 };
    expect(getTravelForecast(leavingAtNight, port).windDiscount).toBe(8);
    const arrived = travel(leavingAtNight, port);
    expect(arrived.gift?.usedOnDay).toBe(leavingAtNight.day);
    expect(arrived.day).toBe(leavingAtNight.day + 1);
    expect(getTravelForecast(arrived, harbor).windDiscount).toBe(8);
  });
});
