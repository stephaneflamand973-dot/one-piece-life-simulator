import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  getActiveContract,
  getPortContracts,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  takeContract,
  travel,
  travelBlockReason,
  type GameState,
  type WorldConfig,
} from ".";
import { contractActionHours, portContractId } from "./contracts";
import {
  chartLoguetown,
  crossReverseMountain,
  getRegionalPorts,
  getRegionPassageBlockReason,
} from "./grand-line";
import {
  acquireDrumPose,
  chartLittleGarden,
  getParadiseStatus,
} from "./paradise";
import { portClock } from "./turn";

const home = "port-ecume";
const loguetown = "loguetown";
const cape = "twin-cape";
const whisky = "whisky-peak";
const garden = "little-garden";
const drum = "drum-island";

function begin(world: Partial<WorldConfig> = {}, career = "Cartographe") {
  const state = startGame(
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
      career,
      temperament: "Curieuse",
      ambition: "Dessiner les côtes",
      appearance: "Une veste bleue",
    },
  );
  return { ...state, stats: { ...state.stats, coins: 150, energy: 100 } };
}

function sail(state: GameState, destinationId: string): GameState {
  const arrived = travel(state, destinationId);
  expect(arrived.location).toBe(destinationId);
  const choice = arrived.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(arrived, choice.id) : arrived;
}

function reachCape(world: Partial<WorldConfig> = {}, career = "Cartographe") {
  const start = begin(world, career);
  const known =
    career === "Pirate" ? start : chartLoguetown(sail(start, "relais-souffle"));
  return crossReverseMountain(sail(known, loguetown));
}

function reachWhisky(world: Partial<WorldConfig> = {}, career = "Cartographe") {
  return sail(performActivity(reachCape(world, career), "rest"), whisky);
}

function finishTracking(state: GameState) {
  const charted = chartLittleGarden(state);
  return performActivity(performActivity(charted, "rest"), "rest");
}

function reachGarden(world: Partial<WorldConfig> = {}) {
  return sail(finishTracking(reachWhisky(world)), garden);
}

const clock = ({ day, hour }: GameState) => portClock(day, hour);
const islandIds = (state: GameState) => state.islands.map(({ id }) => id);
const contractDestinations = (state: GameState) =>
  getPortContracts(state)
    .map(({ destinationId }) => destinationId)
    .sort();

describe("de Whisky Peak à Drum", () => {
  it.each([
    { career: "Cartographe", length: 8 },
    { career: "Pirate", length: 7 },
  ])(
    "reprend la carte 0.10.0 du $career sans migration obligatoire",
    ({ career, length }) => {
      const atPort = reachWhisky({}, career);
      const restored = decodeSave(encodeSave(atPort));
      expect(restored).toEqual(atPort);
      expect(restored.islands).toHaveLength(length);
      expect(restored.grandLine).toEqual({ logReadyAt: expect.any(Number) });
      expect(getParadiseStatus(restored)).toMatchObject({ stage: "chart" });
      expect(contractDestinations(restored)).toEqual([cape]);
    },
  );

  it("relève Little Garden, puis ouvre son accès à la fin de huit heures de réglage", () => {
    const atPort = reachWhisky();
    const atCape = reachCape();
    expect(chartLittleGarden(atCape)).toBe(atCape);
    const occupied = performActivity(atPort, "explore");
    expect(occupied.pendingEvent).not.toBeNull();
    expect(chartLittleGarden(occupied)).toBe(occupied);
    expect(getParadiseStatus(atPort).action).toMatchObject({
      label: "Relever le cap vers Little Garden",
      cost: { hours: 1, energy: 0, coins: 0 },
      blockReason: null,
    });

    const charted = chartLittleGarden(atPort);
    expect(clock(charted)).toBe(clock(atPort) + 1);
    expect(charted.random).toBe(atPort.random);
    expect(charted.stats).toEqual(atPort.stats);
    expect(charted.visited).toEqual(atPort.visited);
    expect(islandIds(charted)).toEqual([...islandIds(atPort), garden]);
    expect(charted.grandLine?.littleGardenReadyAt).toBe(clock(charted) + 8);
    expect(chartLittleGarden(charted)).toBe(charted);
    const restored = decodeSave(encodeSave(charted));
    expect(getParadiseStatus(restored)).toMatchObject({
      stage: "tracking",
      hoursRemaining: 8,
    });
    expect(travelBlockReason(restored, garden)).toEqual(expect.any(String));
    expect(travel(restored, garden, "offshore")).toBe(restored);
    expect(getRegionPassageBlockReason(restored, cape)).toBeNull();
    expect(contractDestinations(restored)).toEqual([cape]);

    const rested = performActivity(restored, "rest");
    expect(getParadiseStatus(rested).hoursRemaining).toBe(2);
    const ready = performActivity(rested, "trade");
    expect(clock(ready)).toBe(charted.grandLine?.littleGardenReadyAt);
    expect(getParadiseStatus(ready)).toMatchObject({
      stage: "sail-little-garden",
      hoursRemaining: 0,
    });
    expect(getRegionPassageBlockReason(ready, garden)).toBeNull();
    expect(contractDestinations(ready)).toEqual([garden, cape]);
    expect(isGameState(ready)).toBe(true);
  });

  it("reçoit l’Eternal Pose de Drum en aidant au bon port et selon les ressources", () => {
    const atPort = reachGarden();
    const atWhisky = reachWhisky();
    expect(acquireDrumPose(atWhisky)).toBe(atWhisky);
    expect(getParadiseStatus(atPort)).toMatchObject({
      stage: "expedition",
      action: {
        label: "Aider les navigateurs",
        cost: { hours: 4, energy: 20, coins: 0 },
        effects: expect.arrayContaining([
          { stat: "energy", min: -20, max: -20 },
          { stat: "skill", min: 2, max: 2 },
          { stat: "reputation", min: 3, max: 3 },
        ]),
        blockReason: null,
      },
    });
    const tired = { ...atPort, stats: { ...atPort.stats, energy: 19 } };
    const injured = { ...atPort, stats: { ...atPort.stats, health: 11 } };
    const encounter = performActivity(atPort, "explore");
    expect(encounter.pendingEvent).not.toBeNull();
    for (const blocked of [tired, injured, encounter]) {
      expect(getParadiseStatus(blocked).action?.blockReason).toEqual(
        expect.any(String),
      );
      expect(acquireDrumPose(blocked)).toBe(blocked);
    }

    const charted = acquireDrumPose(atPort);
    expect(clock(charted)).toBe(clock(atPort) + 4);
    expect(charted.random).toBe(atPort.random);
    expect(charted.stats).toMatchObject({
      energy: atPort.stats.energy - 20,
      coins: atPort.stats.coins,
      reputation: atPort.stats.reputation + 3,
      skill: atPort.stats.skill + 2,
    });
    expect(charted.grandLine?.drumCharted).toBe(true);
    expect(charted.visited).toEqual(atPort.visited);
    expect(islandIds(charted)).toEqual([...islandIds(atPort), drum]);
    expect(acquireDrumPose(charted)).toBe(charted);
    expect(getParadiseStatus(charted)).toMatchObject({ stage: "sail-drum" });
    expect(getRegionPassageBlockReason(charted, drum)).toBeNull();
    expect(decodeSave(encodeSave(charted))).toEqual(charted);

    const survival = reachGarden({ difficulty: "survival", pace: "fast" });
    expect(getParadiseStatus(survival).action?.cost).toEqual({
      hours: 6,
      energy: 25,
      coins: 0,
    });
  });

  it("plafonne les gains au total annoncé et bloque une horloge hors plage", () => {
    const atPort = reachGarden();
    const atLimit = {
      ...atPort,
      stats: { ...atPort.stats, energy: 20, reputation: 99, skill: 100 },
    };
    const forecast = getParadiseStatus(atLimit).action;
    expect(forecast?.blockReason).toBeNull();
    expect(forecast?.effects).toContainEqual({
      stat: "reputation",
      min: 1,
      max: 1,
    });
    expect(forecast?.effects.some(({ stat }) => stat === "skill")).toBe(false);
    expect(acquireDrumPose(atLimit).stats).toMatchObject({
      energy: 0,
      reputation: 100,
      skill: 100,
    });

    const lastHour = Number.MAX_SAFE_INTEGER - 1;
    const nearLimit = {
      day: Math.floor(lastHour / 24) + 1,
      hour: lastHour % 24,
    };
    const lateChart = { ...reachWhisky(), ...nearLimit };
    const lateExpedition = { ...atPort, ...nearLimit };
    expect(chartLittleGarden(lateChart)).toBe(lateChart);
    expect(acquireDrumPose(lateExpedition)).toBe(lateExpedition);
  });

  it("autorise l’aller-retour voisin et refuse les sauts, y compris les frets non adjacents", () => {
    const ready = acquireDrumPose(reachGarden());
    expect(getRegionalPorts(ready).map(({ id }) => id)).toEqual([
      cape,
      whisky,
      garden,
      drum,
    ]);
    for (const destinationId of [home, cape]) {
      expect(getRegionPassageBlockReason(ready, destinationId)).toEqual(
        expect.any(String),
      );
      expect(travel(ready, destinationId)).toBe(ready);
    }
    expect(contractDestinations(ready)).toEqual([drum, whisky]);
    const offer = getPortContracts(ready).find(
      ({ destinationId }) => destinationId === drum,
    )!;
    const withFreight = takeContract(ready, offer.id);
    const active = getActiveContract(withFreight)!;
    expect(isGameState(withFreight)).toBe(true);

    const invalidContract = {
      ...active.contract,
      destinationId: cape,
      id: portContractId(
        garden,
        cape,
        active.dueAt - active.contract.hours - contractActionHours,
      ),
    };
    expect(
      isGameState({
        ...withFreight,
        contractBook: {
          active: { ...active, contract: invalidContract },
          completed: 0,
        },
      }),
    ).toBe(false);

    const arrived = sail(ready, drum);
    expect(isGameState(arrived)).toBe(true);
    expect(getParadiseStatus(arrived)).toMatchObject({ stage: "drum" });
    expect(contractDestinations(arrived)).toEqual([garden]);
    expect(travel(arrived, whisky, "offshore")).toBe(arrived);
    expect(sail(arrived, garden).location).toBe(garden);
  });

  it("rejette les sauvegardes dont les routes, les escales ou les horloges se contredisent", () => {
    const atPort = reachWhisky();
    const charted = chartLittleGarden(atPort);
    const ready = acquireDrumPose(reachGarden());
    for (const corrupted of [
      { ...atPort, islands: charted.islands },
      { ...charted, islands: atPort.islands },
      {
        ...charted,
        grandLine: {
          ...charted.grandLine,
          littleGardenReadyAt: clock(charted) + 9,
        },
      },
      { ...charted, visited: [...charted.visited, garden], location: garden },
      { ...ready, grandLine: { ...ready.grandLine, drumCharted: false } },
      {
        ...ready,
        islands: [
          ...ready.islands.slice(0, -2),
          ...ready.islands.slice(-2).reverse(),
        ],
      },
    ]) {
      expect(isGameState(corrupted)).toBe(false);
    }
  });
});
