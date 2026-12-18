import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  applyContactAction,
  attuneGift,
  caravanTravel,
  chartJaya,
  chartLittleGarden,
  chartLoguetown,
  chartNanohana,
  crossReverseMountain,
  deliverContract,
  foundPirateCrew,
  getCaravanForecast,
  getMarketQuotes,
  getPiratePanel,
  getPortContact,
  getPortContracts,
  getSkyStatus,
  getTravelForecast,
  getWaterSevenStatus,
  isGameState,
  performActivity,
  performSkyAction,
  performWaterSevenAction,
  prepareAlabastaRoute,
  recruitPirate,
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
  jaya,
  littleGarden,
  loguetown,
  nanohana,
  waterSeven,
  whiskyPeak,
} from "./content";
import { portClock } from "./turn";

const clock = ({ day, hour }: GameState) => portClock(day, hour);
const roundTrip = (state: GameState) => decodeSave(encodeSave(state));

function provision(state: GameState): GameState {
  return {
    ...state,
    stats: { ...state.stats, health: 85, energy: 100, coins: 150 },
  };
}

function settle(state: GameState): GameState {
  const choice = state.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(state, choice.id) : state;
}

function sail(state: GameState, destination: string): GameState {
  const arrival = settle(travel(provision(state), destination));
  expect(arrival.location).toBe(destination);
  return arrival;
}

function surveyedSkypiea(career = "Cartographe") {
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
      career,
      temperament: "Curieuse",
      ambition: "Dessiner les côtes",
      appearance: "Une veste bleue",
    },
  );
  const eastBlue =
    career === "Pirate" ? start : chartLoguetown(sail(start, "relais-souffle"));
  const log = sail(eastBlue, loguetown.id);
  const cape = settle(crossReverseMountain(log));
  const whisky = sail(performActivity(cape, "rest"), whiskyPeak.id);
  const tracking = chartLittleGarden(whisky);
  const garden = sail(
    performActivity(performActivity(tracking, "rest"), "rest"),
    littleGarden.id,
  );
  const drum = sail(acquireDrumPose(provision(garden)), drumIsland.id);
  const coast = sail(chartNanohana(drum), nanohana.id);
  const desert = caravanTravel(
    prepareAlabastaRoute(provision(coast), "relays"),
    alubarna.id,
  );
  const mockTown = sail(
    chartJaya(caravanTravel(provision(desert), nanohana.id)),
    jaya.id,
  );
  const dossier = studyJaya(studyJaya(mockTown, "currents"), "witnesses");
  const prepared = performSkyAction(provision(dossier), "prepare");
  const departure = performSkyAction(prepared, "wait");
  return performSkyAction(performSkyAction(departure, "ascend"), "survey");
}

function chartFromJaya(career?: string) {
  return performWaterSevenAction(
    performSkyAction(surveyedSkypiea(career), "descend"),
    "chart",
  );
}

describe("la route de Water Seven", () => {
  it("attend le retour à Jaya avant de relever le cap et ouvrir le fret", () => {
    const surveyed = roundTrip(surveyedSkypiea());
    expect(surveyed.grandLine?.skySurveyed).toBe(true);
    expect(getWaterSevenStatus(surveyed).stage).toBe("none");
    expect(performWaterSevenAction(surveyed, "chart")).toBe(surveyed);
    const shore = roundTrip(performSkyAction(surveyed, "descend"));
    expect(travel(shore, waterSeven.id)).toBe(shore);
    expect(getWaterSevenStatus(shore)).toMatchObject({
      stage: "chart",
      actions: [{ id: "chart", cost: { hours: 2, energy: 6, coins: 0 } }],
    });
    const charted = roundTrip(performWaterSevenAction(shore, "chart"));
    expect(clock(charted) - clock(shore)).toBe(2);
    expect(charted.random).toBe(shore.random);
    expect(charted.visited).toEqual(shore.visited);
    expect(charted.islands.at(-1)).toEqual(waterSeven);
    expect(performWaterSevenAction(charted, "chart")).toBe(charted);
    expect(getWaterSevenStatus(charted).stage).toBe("route");
    const offer = getPortContracts(charted).find(
      ({ destinationId }) => destinationId === waterSeven.id,
    )!;
    expect(offer.originId).toBe(jaya.id);
    const accepted = roundTrip(takeContract(charted, offer.id));
    const arrived = roundTrip(sail(accepted, waterSeven.id));
    expect(deliverContract(arrived).contractBook?.completed).toBe(1);
    expect(performWaterSevenAction(charted, "hull")).toBe(charted);
    expect(getTravelForecast(arrived, nanohana.id).blockReason).toBeTruthy();
    expect(getTravelForecast(arrived, jaya.id).blockReason).toBeNull();
    expect(
      getPortContracts(deliverContract(arrived)).map(
        ({ destinationId }) => destinationId,
      ),
    ).toEqual([jaya.id]);
  });

  it("conserve la spécialité du chantier et la relation de Néris à Water Seven", () => {
    const port = sail(chartFromJaya(), waterSeven.id);
    for (const seed of ["AUBE-271", "Pavillon-5", "atlas-52"]) {
      const quotes = getMarketQuotes({
        ...port,
        world: { ...port.world, seed },
      });
      expect(quotes.sort((a, b) => a.buy - b.buy)[0].id).toBe("canvas");
    }
    expect(getPortContact(port)).toMatchObject({
      name: "Néris",
      role: "Charpentière des canaux",
      trust: 0,
    });
    const helped = roundTrip(applyContactAction(port, "help"));
    const returned = sail(helped, jaya.id);
    expect(getPortContact(returned).trust).toBe(0);
    expect(getPortContact(sail(returned, waterSeven.id))).toMatchObject({
      name: "Néris",
      trust: 1,
    });
  });

  it("garde le calfat de Water Seven dans l’équipage sans double recrutement", () => {
    const captain = foundPirateCrew(
      chartFromJaya("Pirate"),
      "Les Écluses",
      "Étrave",
    );
    const arrived = sail(captain, waterSeven.id);
    const member = { name: "Tilio", role: "Calfat" };
    expect(getPiratePanel(arrived)?.recruit).toMatchObject({
      ...member,
      blockReason: null,
    });
    const hired = roundTrip(recruitPirate(arrived));
    expect(hired.stats.coins).toBe(arrived.stats.coins - 8);
    expect(clock(hired) - clock(arrived)).toBe(2);
    expect(hired.piracy?.recruited).toEqual([waterSeven.id]);
    expect(getPiratePanel(hired)?.crew?.members).toEqual([member]);
    const back = roundTrip(sail(sail(hired, jaya.id), waterSeven.id));
    expect(getPiratePanel(back)?.recruit?.blockReason).toBeTruthy();
    expect(recruitPirate(back)).toBe(back);
    expect(getPiratePanel(back)?.crew?.members).toEqual([member]);
  });

  it("affiche le blocage de récupération et permet de remplacer un aménagement", () => {
    const arrived = roundTrip(sail(chartFromJaya(), waterSeven.id));
    const lowFunds = { ...arrived, stats: { ...arrived.stats, coins: 17 } };
    expect(getWaterSevenStatus(lowFunds).actions).toMatchObject([
      {
        id: "hull",
        needsRecovery: true,
        blockReason: "Il manque 1 pièce.",
      },
      { id: "rigging", needsRecovery: true },
    ]);
    expect(performWaterSevenAction(lowFunds, "hull")).toBe(lowFunds);
    const exhausted = {
      ...lowFunds,
      stats: { ...lowFunds.stats, energy: 20, coins: 1 },
    };
    expect(getWaterSevenStatus(exhausted).actions[0].blockReason).toBe(
      "Il manque 17 pièces. Reposez-vous avant de travailler.",
    );
    const withEncounter = performActivity(arrived, "explore");
    expect(getWaterSevenStatus(withEncounter).actions[0]).toMatchObject({
      blockReason: "Terminez la rencontre en cours.",
      needsRecovery: false,
    });
    const hull = roundTrip(performWaterSevenAction(arrived, "hull"));
    expect(hull.grandLine?.waterSevenRefit).toBe("hull");
    expect(clock(hull) - clock(arrived)).toBe(3);
    expect(hull.stats.coins).toBe(arrived.stats.coins - 18);
    expect(hull.stats.energy).toBe(arrived.stats.energy - 12);
    expect(performWaterSevenAction(hull, "hull")).toBe(hull);
    expect(getWaterSevenStatus(hull)).toMatchObject({
      stage: "shipyard",
      refit: "hull",
      actions: [
        {
          id: "hull",
          needsRecovery: false,
          blockReason: "Cet aménagement est déjà installé.",
        },
        { id: "rigging", needsRecovery: false, blockReason: null },
      ],
    });
    const rigging = roundTrip(performWaterSevenAction(hull, "rigging"));
    expect(rigging.grandLine?.waterSevenRefit).toBe("rigging");
    expect(rigging.stats.coins).toBe(arrived.stats.coins - 36);
    expect(rigging.random).toBe(arrived.random);
  });

  it("applique le gréement à la côte et au large, avec le don plafonné", () => {
    const arrived = sail(chartFromJaya(), waterSeven.id);
    const installed = roundTrip(performWaterSevenAction(arrived, "rigging"));
    for (const route of ["coastal", "offshore"] as const) {
      const base = getTravelForecast(arrived, jaya.id, route);
      const forecast = getTravelForecast(installed, jaya.id, route);
      expect(forecast.cost).toEqual({
        ...base.cost,
        energy: base.cost.energy - 4,
      });
      const crossed = travel(installed, jaya.id, route);
      expect(crossed.stats.energy).toBe(
        installed.stats.energy - forecast.cost.energy,
      );
      expect(crossed.journal[0].text).toContain(
        "Le gréement allège la traversée.",
      );
    }
    const helped = attuneGift(
      { ...installed, world: { ...installed.world, difficulty: "story" } },
      "winds",
    );
    const forecast = getTravelForecast(helped, jaya.id);
    expect(forecast.cost.energy).toBe(0);
    expect(forecast.windDiscount).toBe(5);
    expect(travel(helped, jaya.id).stats.energy).toBe(helped.stats.energy);

    const returned = sail(installed, jaya.id);
    const descent = getSkyStatus(
      performSkyAction(performSkyAction(returned, "wait"), "ascend"),
    ).actions.find(({ id }) => id === "descend");
    expect(descent?.cost.energy).toBe(16);

    const atNanohana = sail(returned, nanohana.id);
    const beforeRefit = {
      ...atNanohana,
      grandLine: { ...atNanohana.grandLine!, waterSevenRefit: undefined },
    };
    expect(getCaravanForecast(atNanohana, alubarna.id)?.cost).toEqual(
      getCaravanForecast(beforeRefit, alubarna.id)?.cost,
    );
  });

  it("protège la coque au large sans changer le coût ni le risque de rencontre", () => {
    const arrived = sail(chartFromJaya(), waterSeven.id);
    const refitted = roundTrip(performWaterSevenAction(arrived, "hull"));
    const forecast = (state: GameState) =>
      getTravelForecast(state, jaya.id, "offshore");
    const weatherStates = Array.from({ length: 60 }, (_, day) => ({
      ...arrived,
      world: { ...arrived.world, climate: "harsh" as const },
      day: arrived.day + day,
    }));
    for (const [weather, damage] of [
      ["fair", 0],
      ["swell", 0],
      ["gale", 4],
    ] as const) {
      const before = weatherStates.find(
        (state) => forecast(state).weather === weather,
      )!;
      expect(before).toBeTruthy();
      const protectedState = { ...before, grandLine: refitted.grandLine };
      const preview = forecast(protectedState);
      expect(preview.hullProtection).toBe(weather === "fair" ? 0 : 4);
      expect(preview.eventChance).toBe(forecast(before).eventChance);
      expect(preview.cost).toEqual(forecast(before).cost);
      expect(
        preview.effects.find(({ stat }) => stat === "health")?.min ?? 0,
      ).toBe(damage === 0 ? 0 : -damage);
      const traveled = travel(protectedState, jaya.id, "offshore");
      expect(traveled.stats.health).toBe(protectedState.stats.health - damage);
      expect(traveled.journal[0].text.includes("La coque renforcée")).toBe(
        weather !== "fair",
      );
    }
  });

  it("rejette les sauvegardes qui sautent le relevé, l’arrivée ou l’ordre des escales", () => {
    const charted = chartFromJaya();
    const arrived = sail(charted, waterSeven.id);
    const save = performWaterSevenAction(arrived, "hull");
    expect(isGameState(save)).toBe(true);
    expect(
      isGameState({
        ...charted,
        grandLine: { ...charted.grandLine, skySurveyed: undefined },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...charted,
        grandLine: { ...charted.grandLine, waterSevenRefit: "hull" },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...save,
        grandLine: { ...save.grandLine, waterSevenRefit: "double-renfort" },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...save,
        islands: [
          ...save.islands.slice(0, -2),
          waterSeven,
          save.islands.at(-2),
        ],
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...save,
        grandLine: { ...save.grandLine, waterSevenCharted: undefined },
      }),
    ).toBe(false);
  });
});
