import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  attuneGift,
  caravanTravel,
  chartLittleGarden,
  chartLoguetown,
  chartNanohana,
  crossReverseMountain,
  getAlabastaStatus,
  getCaravanForecast,
  getRegionPassageBlockReason,
  isCaravanLeg,
  isGameState,
  performActivity,
  prepareAlabastaRoute,
  resolveEvent,
  startGame,
  travel,
  type GameState,
} from ".";
import {
  alubarna,
  drumIsland,
  events,
  littleGarden,
  nanohana,
  whiskyPeak,
} from "./content";
import { portClock } from "./turn";

const clock = ({ day, hour }: GameState) => portClock(day, hour);

function begin() {
  return startGame(
    {
      seed: "AUBE-271",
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
      temperament: "Curieuse",
      ambition: "Dessiner les côtes",
      appearance: "Une veste bleue",
    },
  );
}

function stocked(state: GameState): GameState {
  return {
    ...state,
    stats: { ...state.stats, health: 85, energy: 100, morale: 60, coins: 150 },
  };
}

function sail(state: GameState, id: string): GameState {
  const arrival = travel(stocked(state), id);
  expect(arrival.location).toBe(id);
  const choice = arrival.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(arrival, choice.id) : arrival;
}

function atDrum(): GameState {
  const secondPort = sail(begin(), "relais-souffle");
  const cape = crossReverseMountain(
    sail(chartLoguetown(secondPort), "loguetown"),
  );
  const whisky = sail(performActivity(cape, "rest"), whiskyPeak.id);
  const tracking = chartLittleGarden(whisky);
  const garden = sail(
    performActivity(performActivity(tracking, "rest"), "rest"),
    littleGarden.id,
  );
  return sail(acquireDrumPose(stocked(garden)), drumIsland.id);
}

function atNanohana(): GameState {
  return stocked(sail(chartNanohana(atDrum()), nanohana.id));
}

function withEncounter(state: GameState): GameState {
  const { title, text, choices } = events.wreck;
  return { ...state, pendingEvent: { id: "wreck", title, text, choices } };
}

describe("de Drum à la capitale d’Alabasta", () => {
  it("relève la route maritime depuis Drum une seule fois et conserve les anciennes sauvegardes", () => {
    const initial = begin();
    expect(getAlabastaStatus(initial)).toEqual({ stage: "none", actions: [] });
    expect(chartNanohana(initial)).toBe(initial);
    const drum = atDrum();
    expect(decodeSave(encodeSave(drum))).toEqual(drum);
    expect(getRegionPassageBlockReason(drum, nanohana.id)).toMatch(/Drum/);
    const busy = withEncounter(drum);
    expect(getAlabastaStatus(busy).actions[0]?.blockReason).toMatch(
      /rencontre/,
    );
    expect(chartNanohana(busy)).toBe(busy);

    expect(getAlabastaStatus(drum)).toMatchObject({
      stage: "chart",
      actions: [
        {
          id: "chart",
          cost: { hours: 1, coins: 0, energy: 0 },
          blockReason: null,
        },
      ],
    });
    const charted = chartNanohana(drum);
    expect(charted.islands).toEqual([...drum.islands, nanohana]);
    expect(charted.visited).toEqual(drum.visited);
    expect(charted.grandLine?.nanohanaCharted).toBe(true);
    expect(charted.stats).toEqual(drum.stats);
    expect(charted.random).toBe(drum.random);
    expect(clock(charted)).toBe(clock(drum) + 1);
    expect(chartNanohana(charted)).toBe(charted);
    expect(getAlabastaStatus(charted)).toEqual({
      stage: "sail-nanohana",
      actions: [],
    });
    expect(getRegionPassageBlockReason(charted, nanohana.id)).toBeNull();
    expect(decodeSave(encodeSave(charted))).toEqual(charted);
  });

  it.each([
    {
      id: "oases",
      hours: 4,
      energy: 18,
      coins: 0,
      morale: 3,
      skill: 0,
      reputation: 4,
    },
    {
      id: "relays",
      hours: 3,
      energy: 12,
      coins: 8,
      morale: 0,
      skill: 3,
      reputation: 2,
    },
  ] as const)(
    "prépare exclusivement l’itinéraire $id",
    ({ id, hours, energy, coins, morale, skill, reputation }) => {
      const state = atNanohana();
      expect(prepareAlabastaRoute(atDrum(), id)).toMatchObject({
        location: drumIsland.id,
      });
      const status = getAlabastaStatus(state);
      expect(status.stage).toBe("prepare");
      expect(status.actions.map((action) => action.id)).toEqual([
        "oases",
        "relays",
      ]);
      expect(status.actions.find((action) => action.id === id)).toMatchObject({
        cost: { hours, energy, coins },
        blockReason: null,
      });
      const prepared = prepareAlabastaRoute(state, id);
      expect(prepared.grandLine?.alabastaRoute).toBe(id);
      expect(prepared.islands).toEqual([...state.islands, alubarna]);
      expect(prepared.visited).toEqual(state.visited);
      expect(prepared.random).toBe(state.random);
      expect(prepared.stats).toEqual({
        ...state.stats,
        morale: state.stats.morale + morale,
        skill: state.stats.skill + skill,
        reputation: state.stats.reputation + reputation,
        energy: state.stats.energy - energy,
        coins: state.stats.coins - coins,
      });
      expect(clock(prepared)).toBe(clock(state) + hours);
      expect(getAlabastaStatus(prepared)).toEqual({
        stage: "caravan",
        actions: [],
      });
      expect(prepareAlabastaRoute(prepared, "oases")).toBe(prepared);
      expect(prepareAlabastaRoute(prepared, "relays")).toBe(prepared);
      expect(decodeSave(encodeSave(prepared))).toEqual(prepared);
      expect(
        isGameState({
          ...prepared,
          grandLine: { ...prepared.grandLine, alabastaRoute: "other" },
        }),
      ).toBe(false);
      expect(isGameState({ ...prepared, islands: state.islands })).toBe(false);
    },
  );

  it("bloque les préparatifs et les trajets avec les motifs appropriés", () => {
    const state = atNanohana();
    const unavailable = getCaravanForecast(state, alubarna.id);
    expect(unavailable?.blockReason).toMatch(/Préparez.*Nanohana/);
    expect(caravanTravel(state, alubarna.id)).toBe(state);
    expect(getCaravanForecast(state, drumIsland.id)).toBeNull();
    const prepared = prepareAlabastaRoute(state, "relays");
    for (const [stop, message] of [
      [(candidate: GameState) => withEncounter(candidate), /rencontre/],
      [
        (candidate: GameState) => ({
          ...candidate,
          stats: { ...candidate.stats, health: 11 },
        }),
        /Santé/,
      ],
      [
        (candidate: GameState) => ({
          ...candidate,
          stats: { ...candidate.stats, energy: 0 },
        }),
        /Énergie/,
      ],
      [
        (candidate: GameState) => ({
          ...candidate,
          stats: { ...candidate.stats, coins: 0 },
        }),
        /Pièces/,
      ],
    ] as const) {
      const cannotPrepare = stop(state);
      expect(
        getAlabastaStatus(cannotPrepare).actions.find(
          ({ id }) => id === "relays",
        )?.blockReason,
      ).toMatch(message);
      expect(prepareAlabastaRoute(cannotPrepare, "relays")).toBe(cannotPrepare);
      const cannotTravel = stop(prepared);
      expect(
        getCaravanForecast(cannotTravel, alubarna.id)?.blockReason,
      ).toMatch(message);
      expect(caravanTravel(cannotTravel, alubarna.id)).toBe(cannotTravel);
    }
    expect(isCaravanLeg(nanohana.id, alubarna.id)).toBe(true);
    expect(isCaravanLeg(alubarna.id, nanohana.id)).toBe(true);
    expect(isCaravanLeg(drumIsland.id, nanohana.id)).toBe(false);
    expect(travel(prepared, alubarna.id)).toBe(prepared);
    expect(travel(prepared, alubarna.id, "offshore")).toBe(prepared);
  });

  it("applique la chaleur à 06 h et 17 h et ajuste les relais au rythme choisi", () => {
    const prepared = prepareAlabastaRoute(atNanohana(), "relays");
    const state = {
      ...prepared,
      world: { ...prepared.world, pace: "fast", difficulty: "survival" },
    } satisfies GameState;
    for (const hour of [5, 6, 17, 18]) {
      const hot = hour === 6 || hour === 17;
      const forecast = getCaravanForecast({ ...state, hour }, alubarna.id);
      expect(forecast).toMatchObject({
        cost: { hours: 9, energy: hot ? 37 : 31, coins: 12 },
        hot,
        blockReason: null,
      });
      expect(forecast?.effects.filter(({ stat }) => stat === "health")).toEqual(
        hot ? [{ stat: "health", min: -4, max: -4 }] : [],
      );
    }
  });

  it("fait l’aller et le retour, sans lancer de rencontre ni dépenser le Souffle", () => {
    const prepared = prepareAlabastaRoute(atNanohana(), "oases");
    const wind = stocked(
      attuneGift({ ...prepared, careerPractice: 2 }, "winds"),
    );
    expect(wind.gift?.id).toBe("winds");
    const departure = { ...wind, hour: 17 };
    const estimate = getCaravanForecast(departure, alubarna.id);
    expect(estimate?.cost).toEqual({ hours: 8, energy: 26, coins: 12 });
    const arrival = caravanTravel(departure, alubarna.id);
    expect(arrival).toMatchObject({
      location: alubarna.id,
      visited: [...departure.visited, alubarna.id],
      careerPractice: 3,
      pendingEvent: null,
      gift: departure.gift,
      random: departure.random,
      stats: {
        morale: 65,
        energy: 74,
        coins: 138,
        health: 81,
        reputation: departure.stats.reputation + 2,
      },
      journal: [
        {
          title: "Caravane vers Alubarna",
          text: expect.stringMatching(/chaleur/),
        },
        ...departure.journal,
      ],
    });
    expect(clock(arrival)).toBe(clock(departure) + 8);
    expect(getAlabastaStatus(arrival)).toEqual({
      stage: "caravan",
      actions: [],
    });

    const returning = getCaravanForecast(arrival, nanohana.id);
    expect(returning).toMatchObject({
      hot: false,
      cost: { hours: 8, energy: 20, coins: 12 },
    });
    const coast = caravanTravel(arrival, nanohana.id);
    expect(coast).toMatchObject({
      location: nanohana.id,
      visited: arrival.visited,
      careerPractice: 3,
      pendingEvent: null,
      gift: departure.gift,
      random: departure.random,
      stats: {
        health: 81,
        morale: 67,
        energy: 54,
        coins: 126,
        reputation: arrival.stats.reputation,
      },
    });
    expect(clock(coast)).toBe(clock(arrival) + 8);
    const saved = prepareAlabastaRoute(atNanohana(), "oases");
    const savedArrival = caravanTravel(saved, alubarna.id);
    expect(savedArrival.location).toBe(alubarna.id);
    expect(decodeSave(encodeSave(savedArrival))).toEqual(savedArrival);
  });
});
