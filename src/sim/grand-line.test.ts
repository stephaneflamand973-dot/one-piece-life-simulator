import { describe, expect, it } from "vitest";
import {
  abandonContract,
  attuneGift,
  getActiveContract,
  getCargoLoad,
  getMarketQuotes,
  getPortContracts,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  takeContract,
  tradeMarket,
  travel,
  travelBlockReason,
  type GameState,
  type WorldConfig,
} from ".";
import { contractActionHours, portClock, portContractId } from "./contracts";
import {
  chartLoguetown,
  crossReverseMountain,
  getGrandLineStatus,
  getRegionPassageBlockReason,
  getRegionalPorts,
} from "./grand-line";

const home = "port-ecume";
const otherPort = "relais-souffle";
const loguetown = "loguetown";
const cape = "twin-cape";
const whisky = "whisky-peak";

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

function settle(state: GameState) {
  const choice = state.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(state, choice.id) : state;
}

function reachLoguetown(state = begin()) {
  const secondPort = settle(travel(state, otherPort));
  return settle(travel(chartLoguetown(secondPort), loguetown));
}

function time(state: GameState) {
  return portClock(state.day, state.hour);
}

describe("de Loguetown à Grand Line", () => {
  it("ajoute la route de Loguetown après deux escales, sans changer l’ancienne carte", () => {
    const initial = begin();
    expect(initial.islands).toHaveLength(5);
    expect(isGameState(initial)).toBe(true);
    expect(getGrandLineStatus(initial)).toMatchObject({
      region: "east-blue",
      stage: "chart",
    });
    expect(chartLoguetown(initial)).toBe(initial);
    const discovered = settle(travel(initial, otherPort));
    const encounter = performActivity(discovered, "explore");
    expect(encounter.pendingEvent).not.toBeNull();
    expect(chartLoguetown(encounter)).toBe(encounter);

    const chart = getGrandLineStatus(discovered).chart;
    expect(chart).toEqual({
      cost: { hours: 1, energy: 0, coins: 0 },
      blockReason: null,
    });
    const charted = chartLoguetown(discovered);
    expect(charted.islands.slice(0, 5)).toEqual(discovered.islands);
    expect(charted.islands.map(({ id }) => id).at(-1)).toBe(loguetown);
    expect(charted.visited).toEqual(discovered.visited);
    expect(charted.stats).toEqual(discovered.stats);
    expect(charted.random).toBe(discovered.random);
    expect(time(charted)).toBe(time(discovered) + 1);
    expect(chartLoguetown(charted)).toBe(charted);
    expect(getGrandLineStatus(charted).stage).toBe("to-loguetown");
    expect(isGameState(JSON.parse(JSON.stringify(charted)))).toBe(true);

    const [offer] = getPortContracts(discovered);
    const contracted = takeContract(discovered, offer.id);
    const chartedWithFreight = chartLoguetown(contracted);
    expect(chartedWithFreight).not.toBe(contracted);
    expect(getActiveContract(chartedWithFreight)).toEqual(
      getActiveContract(contracted),
    );
    expect(isGameState(chartedWithFreight)).toBe(true);
  });

  it("bloque le passage sans départ de Loguetown, avec un fret actif, en rencontre ou sans ressources", () => {
    const initial = begin();
    expect(crossReverseMountain(initial)).toBe(initial);
    const atPort = reachLoguetown();
    expect(atPort.location).toBe(loguetown);
    expect(getGrandLineStatus(atPort).stage).toBe("cross");

    const [offer] = getPortContracts(atPort);
    const contracted = takeContract(atPort, offer.id);
    expect(getActiveContract(contracted)).not.toBeNull();
    expect(getGrandLineStatus(contracted).crossing?.blockReason).toMatch(
      /fret|contrat/i,
    );
    expect(crossReverseMountain(contracted)).toBe(contracted);
    expect(
      getGrandLineStatus(abandonContract(contracted)).crossing?.blockReason,
    ).toBeNull();

    const encounter = performActivity(atPort, "explore");
    const injured = { ...atPort, stats: { ...atPort.stats, health: 11 } };
    const tired = { ...atPort, stats: { ...atPort.stats, energy: 27 } };
    const broke = { ...atPort, stats: { ...atPort.stats, coins: 14 } };
    expect(encounter.pendingEvent).not.toBeNull();
    for (const blocked of [encounter, injured, tired, broke]) {
      expect(getGrandLineStatus(blocked).crossing?.blockReason).toEqual(
        expect.any(String),
      );
      expect(crossReverseMountain(blocked)).toBe(blocked);
    }
  });

  it("annonce puis applique les coûts, le Souffle, les effets et l’heure du Log Pose", () => {
    const atPort = attuneGift(
      reachLoguetown(begin({ difficulty: "survival" })),
      "winds",
    );
    const before = {
      ...atPort,
      stats: { ...atPort.stats, morale: 98, reputation: 99 },
    };
    const crossing = getGrandLineStatus(before).crossing!;
    expect(crossing.cost).toEqual({ hours: 8, energy: 25, coins: 15 });
    expect(crossing.blockReason).toBeNull();
    expect(crossing.effects).toContainEqual({
      stat: "health",
      min: -6,
      max: -6,
    });
    expect(crossing.effects).toContainEqual({ stat: "morale", min: 2, max: 2 });
    expect(crossing.effects).toContainEqual({
      stat: "reputation",
      min: 1,
      max: 1,
    });

    const crossed = crossReverseMountain(before);
    expect(crossed.location).toBe(cape);
    expect(crossed.random).toBe(before.random);
    expect(crossed.gift?.usedOnDay).toBe(before.day);
    expect(crossed.visited).toEqual([...before.visited, cape]);
    expect(crossed.islands.slice(0, -2)).toEqual(before.islands);
    expect(crossed.islands.slice(-2).map(({ id }) => id)).toEqual([
      cape,
      whisky,
    ]);
    expect(crossed.careerPractice).toBe((before.careerPractice ?? 0) + 1);
    expect(time(crossed)).toBe(time(before) + 8);
    expect(crossed.grandLine).toEqual({ logReadyAt: time(crossed) + 6 });
    for (const { stat, min, max } of crossing.effects) {
      const actual = crossed.stats[stat] - before.stats[stat];
      expect(actual).toBe(min);
      expect(actual).toBe(max);
    }
    expect(crossed.journal[0]).toMatchObject({
      title: "Passage de Reverse Mountain",
    });
    expect(isGameState(JSON.parse(JSON.stringify(crossed)))).toBe(true);
    expect(crossReverseMountain(crossed)).toBe(crossed);
  });

  it("ouvre la liaison du Cap à Whisky Peak après six heures et permet le retour au Cap", () => {
    const crossed = crossReverseMountain(reachLoguetown());
    expect(getRegionalPorts(crossed).map(({ id }) => id)).toEqual([
      cape,
      whisky,
    ]);
    expect(getGrandLineStatus(crossed)).toMatchObject({
      stage: "calibrating",
      region: "grand-line",
      logPose: { hoursRemaining: 6 },
    });
    expect(getRegionPassageBlockReason(crossed, loguetown)).toEqual(
      expect.any(String),
    );
    expect(travel(crossed, loguetown)).toBe(crossed);
    expect(travelBlockReason(crossed, whisky)).toMatch(/Log Pose/i);
    expect(travel(crossed, whisky, "offshore")).toBe(crossed);
    expect(getPortContracts(crossed)).toEqual([]);

    const ready = performActivity(crossed, "rest");
    expect(getGrandLineStatus(ready)).toMatchObject({
      stage: "ready",
      logPose: { hoursRemaining: 0 },
    });
    expect(getRegionPassageBlockReason(ready, whisky)).toBeNull();
    expect(
      getPortContracts(ready).map(({ destinationId }) => destinationId),
    ).toEqual([whisky]);

    const funded = { ...ready, stats: { ...ready.stats, coins: 40 } };
    const arrived = settle(travel(funded, whisky));
    expect(arrived.location).toBe(whisky);
    expect(
      getPortContracts(arrived).map(({ destinationId }) => destinationId),
    ).toEqual([cape]);
    expect(isGameState(arrived)).toBe(true);
    expect(travel(arrived, cape).location).toBe(cape);
  });

  it("transporte la cargaison commerciale vers le nouveau port", () => {
    const cargaison = tradeMarket(begin(), "buy", "salt", 1);
    const crossed = crossReverseMountain(reachLoguetown(cargaison));
    expect(crossed.location).toBe(cape);
    expect(getCargoLoad(crossed)).toBe(1);
    expect(
      getMarketQuotes(crossed).find(({ id }) => id === "salt")?.quantity,
    ).toBe(1);
    expect(getCargoLoad(tradeMarket(crossed, "sell", "salt", 1))).toBe(0);
  });

  it("conserve les cinq îles des Pirates lorsque Loguetown était déjà ouverte", () => {
    const initial = begin();
    const pirate = startGame(initial.world, {
      ...initial.character,
      career: "Pirate",
    });
    expect(pirate.islands).toHaveLength(5);
    expect(getGrandLineStatus(pirate).stage).toBe("to-loguetown");
    expect(chartLoguetown(pirate)).toBe(pirate);
    const atPort = settle(travel(pirate, loguetown));
    const crossed = crossReverseMountain(atPort);
    expect(crossed.islands).toHaveLength(7);
    expect(crossed.islands.slice(0, 5)).toEqual(pirate.islands);
    expect(isGameState(JSON.parse(JSON.stringify(crossed)))).toBe(true);
  });

  it("rejette les cartes, heures de calibrage et contrats incohérents à l’import", () => {
    const crossed = crossReverseMountain(reachLoguetown());
    expect(isGameState({ ...crossed, grandLine: undefined })).toBe(false);
    expect(isGameState({ ...crossed, location: loguetown })).toBe(false);
    expect(
      isGameState({ ...crossed, grandLine: { logReadyAt: time(crossed) + 7 } }),
    ).toBe(false);
    expect(
      isGameState({ ...crossed, islands: [...crossed.islands].reverse() }),
    ).toBe(false);

    const ready = performActivity(crossed, "rest");
    const [offer] = getPortContracts(ready);
    const accepted = takeContract(ready, offer.id);
    const active = getActiveContract(accepted)!;
    expect(isGameState(accepted)).toBe(true);
    const contract = {
      ...active.contract,
      destinationId: loguetown,
      id: portContractId(
        cape,
        loguetown,
        active.dueAt - active.contract.hours - contractActionHours,
      ),
    };
    const corrupted = {
      ...accepted,
      contractBook: { active: { ...active, contract }, completed: 0 },
    };
    expect(isGameState(corrupted)).toBe(false);

    const stranded = {
      ...contract,
      originId: loguetown,
      destinationId: home,
      id: portContractId(
        loguetown,
        home,
        active.dueAt - active.contract.hours - contractActionHours,
      ),
    };
    expect(
      isGameState({
        ...accepted,
        contractBook: {
          active: { ...active, contract: stranded },
          completed: 0,
        },
      }),
    ).toBe(false);
  });
});
