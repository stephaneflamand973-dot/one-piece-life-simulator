import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  attuneGift,
  caravanTravel,
  chartJaya,
  chartLittleGarden,
  chartLoguetown,
  chartNanohana,
  crossReverseMountain,
  getMarketQuotes,
  getPortContracts,
  getRegionalPorts,
  getSkyStatus,
  isGameState,
  performActivity,
  performSkyAction,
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
  skypiea,
  whiskyPeak,
} from "./content";
import { advanceTurn, portClock } from "./turn";

const clock = ({ day, hour }: GameState) => portClock(day, hour);
const roundTrip = (state: GameState) => decodeSave(encodeSave(state));

function stocked(state: GameState): GameState {
  return {
    ...state,
    stats: { ...state.stats, health: 85, energy: 100, morale: 60, coins: 150 },
  };
}

function clearEncounter(state: GameState): GameState {
  const choice = state.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(state, choice.id) : state;
}

function sail(state: GameState, id: string): GameState {
  const arrival = travel(stocked(state), id);
  expect(arrival.location).toBe(id);
  return clearEncounter(arrival);
}

function atJaya() {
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
  const loguetown = sail(chartLoguetown(eastBlue), "loguetown");
  const cape = clearEncounter(crossReverseMountain(loguetown));
  const whisky = sail(performActivity(cape, "rest"), whiskyPeak.id);
  const tracking = chartLittleGarden(whisky);
  const garden = sail(
    performActivity(performActivity(tracking, "rest"), "rest"),
    littleGarden.id,
  );
  const drum = sail(acquireDrumPose(stocked(garden)), drumIsland.id);
  const coast = sail(chartNanohana(drum), nanohana.id);
  const desert = caravanTravel(
    prepareAlabastaRoute(stocked(coast), "relays"),
    alubarna.id,
  );
  return stocked(
    sail(chartJaya(caravanTravel(stocked(desert), nanohana.id)), jaya.id),
  );
}

function withDossier(state = atJaya()) {
  return studyJaya(studyJaya(state, "currents"), "witnesses");
}

function atHour(state: GameState, hour: number): GameState {
  const hours = (24 + hour - state.hour) % 24;
  if (hours === 0) return state;
  return advanceTurn(
    state,
    { hours, energy: 0, coins: 0 },
    {},
    "Attente au port",
    "Le temps passe.",
  );
}

function atDeparture(state = withDossier()): GameState {
  return atHour(performSkyAction(state, "prepare"), 6);
}

describe("la route céleste entre Jaya et Skypiea", () => {
  it("reprend les sauvegardes de Jaya et prépare sans ajouter d’escale anticipée", () => {
    const firstClue = studyJaya(atJaya(), "currents");
    expect(roundTrip(firstClue)).toEqual(firstClue);
    expect(getSkyStatus(firstClue)).toMatchObject({
      stage: "none",
      actions: [],
    });
    expect(performSkyAction(firstClue, "prepare")).toBe(firstClue);

    const dossier = studyJaya(firstClue, "witnesses");
    expect(roundTrip(dossier)).toEqual(dossier);
    expect(performSkyAction(dossier, "ascend")).toBe(dossier);
    expect(getSkyStatus(dossier)).toMatchObject({
      stage: "prepare",
      actions: [
        {
          id: "prepare",
          cost: { hours: 2, energy: 8, coins: 4 },
          blockReason: null,
        },
      ],
    });
    const prepared = roundTrip(performSkyAction(dossier, "prepare"));
    expect(clock(prepared) - clock(dossier)).toBe(2);
    expect(prepared.stats).toEqual({
      ...dossier.stats,
      energy: dossier.stats.energy - 8,
      coins: dossier.stats.coins - 4,
    });
    expect(prepared.grandLine?.skyPrepared).toBe(true);
    expect(prepared.islands).toEqual(dossier.islands);
    expect(prepared.visited).toEqual(dossier.visited);
    expect(prepared.random).toBe(dossier.random);
    expect(getSkyStatus(prepared).stage).toBe("ascent");
    expect(performSkyAction(prepared, "prepare")).toBe(prepared);
  });

  it("annonce les fenêtres exactes et attend le prochain courant selon l’horloge", () => {
    const prepared = atDeparture();
    const windows = [
      [0, 6],
      [5, 1],
      [6, 0],
      [11, 0],
      [12, 6],
      [17, 1],
      [18, 0],
      [23, 0],
    ] as const;
    for (const [hour, delay] of windows) {
      const state = atHour(prepared, hour);
      const preview = getSkyStatus(state);
      expect(preview.hoursUntilCurrent).toBe(delay);
      const ascent = preview.actions.find(({ id }) => id === "ascend");
      if (delay === 0) {
        expect(ascent?.blockReason).toBeNull();
        expect(preview.actions.some(({ id }) => id === "wait")).toBe(false);
        expect(performSkyAction(state, "wait")).toBe(state);
      } else {
        expect(ascent?.blockReason).toBeTruthy();
        expect(performSkyAction(state, "ascend")).toBe(state);
        expect(preview.actions.find(({ id }) => id === "wait")).toMatchObject({
          cost: { hours: delay, energy: 0, coins: 0 },
          effects: [],
          blockReason: null,
        });
        const waited = roundTrip(performSkyAction(state, "wait"));
        expect(clock(waited) - clock(state)).toBe(delay);
        expect(waited.stats).toEqual(state.stats);
        expect(getSkyStatus(waited).hoursUntilCurrent).toBe(0);
      }
    }
  });

  it("garde l’attente exacte en Survie et adapte les autres coûts au rythme", () => {
    const dossier = withDossier();
    const fast: GameState = {
      ...dossier,
      world: { ...dossier.world, difficulty: "survival", pace: "fast" },
    };
    expect(getSkyStatus(fast).actions[0].cost).toEqual({
      hours: 3,
      energy: 13,
      coins: 4,
    });
    const prepared = atHour(performSkyAction(fast, "prepare"), 13);
    const fatigued = {
      ...prepared,
      stats: { ...prepared.stats, energy: 0, health: 1 },
    };
    const waited = performSkyAction(fatigued, "wait");
    expect(clock(waited) - clock(fatigued)).toBe(5);
    expect(waited.stats).toEqual(fatigued.stats);
    expect(
      getSkyStatus(waited).actions.find(({ id }) => id === "ascend")?.cost,
    ).toEqual({ hours: 6, energy: 25, coins: 8 });
    expect(performSkyAction(waited, "ascend")).toBe(waited);
  });

  it("sauvegarde l’ascension, le relevé et le retour, puis réutilise la même liaison", () => {
    const state = atDeparture({
      ...attuneGift(withDossier(), "winds"),
      careerPractice: 3,
    });
    expect(
      getSkyStatus(state).actions.find(({ id }) => id === "ascend")?.effects,
    ).toContainEqual({ stat: "health", min: -4, max: -4 });
    const arrived = roundTrip(performSkyAction(state, "ascend"));
    expect(clock(arrived) - clock(state)).toBe(4);
    expect(arrived.location).toBe(skypiea.id);
    expect(arrived.islands).toEqual([...state.islands, skypiea]);
    expect(arrived.visited).toEqual([...state.visited, skypiea.id]);
    expect(arrived.careerPractice).toBe(4);
    expect(arrived.stats).toEqual({
      ...state.stats,
      health: state.stats.health - 4,
      energy: state.stats.energy - 20,
      coins: state.stats.coins - 8,
      morale: state.stats.morale + 6,
      reputation: state.stats.reputation + 3,
    });
    expect(arrived.gift).toEqual(state.gift);
    expect(arrived.random).toBe(state.random);
    expect(arrived.pendingEvent).toBeNull();
    expect(getSkyStatus(arrived)).toMatchObject({
      stage: "island",
      surveyed: false,
    });
    expect(getRegionalPorts(arrived).at(-1)).toEqual(skypiea);
    expect(getMarketQuotes(arrived, jaya.id)).toEqual(
      getMarketQuotes(state, jaya.id),
    );
    expect(getPortContracts(arrived)).toEqual([]);
    expect(travel(arrived, jaya.id)).toBe(arrived);

    const surveyed = roundTrip(performSkyAction(arrived, "survey"));
    expect(clock(surveyed) - clock(arrived)).toBe(3);
    expect(surveyed.stats).toEqual({
      ...arrived.stats,
      energy: arrived.stats.energy - 10,
      skill: arrived.stats.skill + 3,
      reputation: arrived.stats.reputation + 2,
    });
    expect(getSkyStatus(surveyed)).toMatchObject({
      stage: "island",
      surveyed: true,
      actions: [{ id: "descend", cost: { hours: 4, energy: 16, coins: 0 } }],
    });
    expect(performSkyAction(surveyed, "survey")).toBe(surveyed);

    const returned = roundTrip(performSkyAction(surveyed, "descend"));
    expect(clock(returned) - clock(surveyed)).toBe(4);
    expect(returned.location).toBe(jaya.id);
    expect(returned.stats).toEqual({
      ...surveyed.stats,
      energy: surveyed.stats.energy - 16,
    });
    expect(returned.gift).toEqual(state.gift);
    expect(returned.random).toBe(state.random);
    expect(returned.pendingEvent).toBeNull();
    expect(
      getPortContracts(returned).map(({ destinationId }) => destinationId),
    ).toEqual([nanohana.id]);
    expect(travel(returned, skypiea.id)).toBe(returned);

    const departAgain = atHour(performActivity(returned, "rest"), 18);
    const again = roundTrip(performSkyAction(departAgain, "ascend"));
    expect(again.islands).toEqual(returned.islands);
    expect(again.visited).toEqual(returned.visited);
    expect(again.stats.morale).toBe(departAgain.stats.morale);
    expect(again.stats.reputation).toBe(departAgain.stats.reputation);
    expect(again.stats.health).toBe(departAgain.stats.health - 4);
    expect(again.careerPractice).toBe(returned.careerPractice);
    expect(getSkyStatus(again).surveyed).toBe(true);
  });

  it("bloque le passage pour le fret, les rencontres et les ressources insuffisantes", () => {
    const ready = atDeparture();
    const [offer] = getPortContracts(ready);
    const freight = roundTrip(takeContract(ready, offer.id));
    expect(
      getSkyStatus(freight).actions.find(({ id }) => id === "ascend")
        ?.blockReason,
    ).toMatch(/fret|contrat/i);
    expect(performSkyAction(freight, "ascend")).toBe(freight);

    const { choices, text, title } = events.wreck;
    const busy = {
      ...ready,
      pendingEvent: { id: "wreck", choices, text, title },
    } as const;
    expect(performSkyAction(busy, "ascend")).toBe(busy);
    const waiting = atHour(busy, 13);
    expect(performSkyAction(waiting, "wait")).toBe(waiting);
    for (const fixed of [{ energy: 19 }, { coins: 7 }, { health: 11 }]) {
      const depleted = { ...ready, stats: { ...ready.stats, ...fixed } };
      expect(performSkyAction(depleted, "ascend")).toBe(depleted);
    }

    const arrived = performSkyAction(ready, "ascend");
    expect(
      isGameState({ ...arrived, contractBook: freight.contractBook }),
    ).toBe(false);
    const exhausted = { ...arrived, stats: { ...arrived.stats, energy: 15 } };
    expect(performSkyAction(exhausted, "descend")).toBe(exhausted);
    expect(
      performSkyAction(performActivity(exhausted, "rest"), "descend").location,
    ).toBe(jaya.id);
  });

  it("rejette des préparatifs et des relevés déclarés en dehors de la progression", () => {
    const undecided = atJaya();
    expect(
      isGameState({
        ...undecided,
        grandLine: { ...undecided.grandLine, skyPrepared: true },
      }),
    ).toBe(false);
    const prepared = atDeparture();
    expect(
      isGameState({
        ...prepared,
        grandLine: { ...prepared.grandLine, skySurveyed: true },
      }),
    ).toBe(false);
    expect(
      isGameState({ ...prepared, islands: [...prepared.islands, skypiea] }),
    ).toBe(false);
    const arrived = performSkyAction(prepared, "ascend");
    expect(
      isGameState({
        ...arrived,
        grandLine: { ...arrived.grandLine, skyPrepared: false },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...arrived,
        grandLine: { ...arrived.grandLine, skyPrepared: undefined },
      }),
    ).toBe(false);
  });
});
