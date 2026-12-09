import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  caravanTravel,
  chartJaya,
  chartLittleGarden,
  chartLoguetown,
  chartNanohana,
  crossReverseMountain,
  deliverContract,
  getJayaStatus,
  getMarketQuotes,
  getPortContracts,
  getTravelForecast,
  isGameState,
  performActivity,
  prepareAlabastaRoute,
  resolveEvent,
  startGame,
  studyJaya,
  takeContract,
  travel,
  type GameState,
} from ".";
import {
  alubarna,
  drumIsland,
  events,
  jaya,
  littleGarden,
  nanohana,
  whiskyPeak,
} from "./content";
import { portClock } from "./turn";

const clock = ({ day, hour }: GameState) => portClock(day, hour);
const roundTrip = (state: GameState) => decodeSave(encodeSave(state));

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

function atNanohana() {
  const start = startGame(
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
  const eastBlue = sail(start, "relais-souffle");
  const cape = crossReverseMountain(
    sail(chartLoguetown(eastBlue), "loguetown"),
  );
  const whisky = sail(performActivity(cape, "rest"), whiskyPeak.id);
  const tracking = chartLittleGarden(whisky);
  const garden = sail(
    performActivity(performActivity(tracking, "rest"), "rest"),
    littleGarden.id,
  );
  const drum = sail(acquireDrumPose(stocked(garden)), drumIsland.id);
  return stocked(sail(chartNanohana(drum), nanohana.id));
}

function atAlubarna(state = atNanohana()) {
  return caravanTravel(
    stocked(prepareAlabastaRoute(state, "relays")),
    alubarna.id,
  );
}

function returnToCoast(state = atAlubarna()) {
  return stocked(caravanTravel(stocked(state), nanohana.id));
}

function atJaya() {
  return stocked(sail(chartJaya(returnToCoast()), jaya.id));
}

describe("la route de Jaya", () => {
  it("ouvre la branche maritime depuis Nanohana après la première visite d’Alubarna", () => {
    const nanohanaBefore = atNanohana();
    expect(getJayaStatus(nanohanaBefore).stage).toBe("none");
    expect(chartJaya(nanohanaBefore)).toBe(nanohanaBefore);
    const alubarnaBefore = atAlubarna(nanohanaBefore);
    expect(chartJaya(alubarnaBefore)).toBe(alubarnaBefore);
    const legacy = returnToCoast(alubarnaBefore);
    expect(roundTrip(legacy)).toEqual(legacy);
    expect(getJayaStatus(legacy)).toMatchObject({
      stage: "chart",
      actions: [
        {
          id: "chart",
          cost: { hours: 2, energy: 8, coins: 0 },
          blockReason: null,
        },
      ],
    });
    expect(getTravelForecast(legacy, jaya.id).blockReason).not.toBeNull();
    const charted = chartJaya(legacy);
    expect(clock(charted) - clock(legacy)).toBe(2);
    expect(charted.stats.energy).toBe(legacy.stats.energy - 8);
    expect(charted.islands).toEqual([...legacy.islands, jaya]);
    expect(getMarketQuotes(charted, nanohana.id)).toEqual(
      getMarketQuotes(legacy, nanohana.id),
    );
    expect(getJayaStatus(roundTrip(charted)).stage).toBe("sail");
    expect(chartJaya(charted)).toBe(charted);
    expect(getTravelForecast(charted, jaya.id).blockReason).toBeNull();

    const inland = caravanTravel(stocked(charted), alubarna.id);
    expect(travel(inland, jaya.id)).toBe(inland);
    expect(
      getPortContracts(inland).map(({ destinationId }) => destinationId),
    ).toEqual([nanohana.id]);
    const jayaState = sail(
      caravanTravel(stocked(inland), nanohana.id),
      jaya.id,
    );
    expect(jayaState.visited.slice(-3)).toEqual([
      nanohana.id,
      alubarna.id,
      jaya.id,
    ]);
    expect(roundTrip(jayaState)).toEqual(jayaState);
    expect(travel(jayaState, alubarna.id, "offshore")).toBe(jayaState);
    expect(getTravelForecast(jayaState, nanohana.id).blockReason).toBeNull();
  });

  it.each([
    ["currents", "witnesses"],
    ["witnesses", "currents"],
  ] as const)(
    "rejoue l’enquête avec %s puis %s et crédite la fin dans le deuxième tour",
    (first, second) => {
      const state = atJaya();
      expect(getJayaStatus(state).actions.map(({ id }) => id)).toEqual([
        "currents",
        "witnesses",
      ]);
      const observed = roundTrip(studyJaya(state, first));
      expect(observed.stats.morale).toBe(state.stats.morale);
      expect(observed.turn).toBe(state.turn + 1);
      expect(studyJaya(observed, first)).toBe(observed);
      expect(getJayaStatus(observed)).toMatchObject({
        stage: "investigate",
        clues: { [first]: true, [second]: false },
      });
      expect(getJayaStatus(observed).actions[0].effects).toContainEqual({
        stat: "morale",
        min: 4,
        max: 4,
      });
      const completed = roundTrip(studyJaya(observed, second));
      expect(completed.stats).toEqual({
        ...state.stats,
        energy: state.stats.energy - 18,
        skill: state.stats.skill + 2,
        reputation: state.stats.reputation + 2,
        morale: state.stats.morale + 4,
        coins: state.stats.coins - 6,
      });
      expect(clock(completed) - clock(state)).toBe(5);
      expect(completed.turn).toBe(state.turn + 2);
      expect(completed.pendingEvent).toBeNull();
      expect(completed.random).toBe(state.random);
      expect(completed.journal[0].title).toBe(
        "Dossier du Knock-Up Stream terminé",
      );
      expect(getJayaStatus(completed)).toMatchObject({
        stage: "complete",
        actions: [],
        clues: { currents: true, witnesses: true },
      });
      expect(studyJaya(completed, second)).toBe(completed);
    },
  );

  it("bloque le relevé et le témoignage si leurs conditions sont insuffisantes", () => {
    const coast = returnToCoast();
    const fatigue = { ...coast, stats: { ...coast.stats, energy: 7 } };
    expect(getJayaStatus(fatigue).actions[0].blockReason).toMatch(/Énergie/);
    expect(chartJaya(fatigue)).toBe(fatigue);
    const state = atJaya();
    const broke = { ...state, stats: { ...state.stats, coins: 5 } };
    expect(
      getJayaStatus(broke).actions.find(({ id }) => id === "witnesses")
        ?.blockReason,
    ).toMatch(/Pièces/);
    expect(studyJaya(broke, "witnesses")).toBe(broke);
    const { choices, text, title } = events.wreck;
    const busy = {
      ...state,
      pendingEvent: { id: "wreck", choices, text, title },
    } as const;
    expect(studyJaya(busy, "currents")).toBe(busy);
    expect(studyJaya(coast, "currents")).toBe(coast);
  });

  it("préserve le fret entre Jaya et sa seule voisine lors du retour", () => {
    const state = atJaya();
    const offers = getPortContracts(state);
    expect(offers.map(({ destinationId }) => destinationId)).toEqual([
      nanohana.id,
    ]);
    const signed = roundTrip(takeContract(state, offers[0].id));
    const coast = sail(signed, nanohana.id);
    expect(roundTrip(deliverContract(coast)).contractBook?.completed).toBe(1);
  });

  it("rejette les indices avant la visite et les premières découvertes dans le mauvais ordre", () => {
    const coast = chartJaya(returnToCoast());
    expect(
      isGameState({
        ...coast,
        grandLine: { ...coast.grandLine, jayaClues: { currents: true } },
      }),
    ).toBe(false);
    const state = atJaya();
    expect(
      isGameState({
        ...state,
        grandLine: { ...state.grandLine, jayaClues: { currents: false } },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...state,
        grandLine: { ...state.grandLine, jayaClues: { unknown: true } },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...state,
        visited: [...state.visited.slice(0, -2), jaya.id, alubarna.id],
      }),
    ).toBe(false);
  });
});
