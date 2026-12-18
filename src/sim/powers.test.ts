import { beforeAll, describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  caravanTravel,
  chartJaya,
  chartLittleGarden,
  chartNanohana,
  crossReverseMountain,
  getSkyStatus,
  isGameState,
  performActivity,
  performSkyAction,
  performWaterSevenAction,
  prepareAlabastaRoute,
  resolveEvent,
  startDuel,
  startGame,
  studyJaya,
  travel,
} from ".";
import {
  alubarna,
  drumIsland,
  jaya,
  littleGarden,
  loguetown,
  nanohana,
  skypiea,
  twinCape,
  waterSeven,
  whiskyPeak,
} from "./content";
import type { GameState } from "./model";
import { eatFruit, getPowerPanel, isFruitId, trainHaki } from "./powers";
import { portClock } from "./turn";

const clock = ({ day, hour }: GameState) => portClock(day, hour);
const roundTrip = (state: GameState) => decodeSave(encodeSave(state));

function provision(state: GameState): GameState {
  return {
    ...state,
    stats: { ...state.stats, health: 80, energy: 100, coins: 150 },
  };
}

function settle(state: GameState): GameState {
  const choice = state.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(state, choice.id) : state;
}

function sail(state: GameState, destination: string): GameState {
  const arrived = settle(travel(provision(state), destination));
  expect(arrived.location).toBe(destination);
  return arrived;
}

function start() {
  return startGame(
    {
      seed: "Pavillon-5",
      climate: "temperate",
      difficulty: "balanced",
      pace: "normal",
    },
    {
      name: "Aria",
      age: 21,
      pronouns: "elle",
      origin: "Port-Écume",
      career: "Pirate",
      temperament: "Curieuse",
      ambition: "Explorer Grand Line",
      appearance: "Un manteau gris",
    },
  );
}

function reachCape() {
  const log = sail(start(), loguetown.id);
  const cape = settle(crossReverseMountain(log));
  expect(cape.location).toBe(twinCape.id);
  return cape;
}

function reachWaterSeven() {
  const whisky = sail(performActivity(reachCape(), "rest"), whiskyPeak.id);
  const tracking = chartLittleGarden(whisky);
  const calibrated = performActivity(performActivity(tracking, "rest"), "rest");
  const garden = sail(calibrated, littleGarden.id);
  const drum = sail(acquireDrumPose(provision(garden)), drumIsland.id);
  const coast = sail(chartNanohana(drum), nanohana.id);
  const preparedDesert = prepareAlabastaRoute(provision(coast), "relays");
  const desert = caravanTravel(preparedDesert, alubarna.id);
  const returned = caravanTravel(provision(desert), nanohana.id);
  const mockTown = sail(chartJaya(returned), jaya.id);
  const dossier = studyJaya(studyJaya(mockTown, "currents"), "witnesses");
  const prepared = performSkyAction(provision(dossier), "prepare");
  const departure = getSkyStatus(prepared).hoursUntilCurrent
    ? performSkyAction(prepared, "wait")
    : prepared;
  const sky = performSkyAction(departure, "ascend");
  expect(sky.location).toBe(skypiea.id);
  const surveyed = performSkyAction(sky, "survey");
  const jayaAfterSurvey = performSkyAction(surveyed, "descend");
  const charted = performWaterSevenAction(jayaAfterSurvey, "chart");
  return { charted, arrived: sail(charted, waterSeven.id) };
}

describe("les Fruits du Démon", () => {
  let destination: ReturnType<typeof reachWaterSeven>;
  beforeAll(() => {
    destination = reachWaterSeven();
  });

  it("réserve les fruits au quai de Water Seven après l’arrivée", () => {
    const legacy = roundTrip(destination.charted);
    expect(legacy.powers).toBeUndefined();
    expect(getPowerPanel(legacy).fruit.offer).toBe(false);
    expect(eatFruit(legacy, "lien")).toBe(legacy);
    expect(isGameState({ ...legacy, powers: { fruit: "lien" } })).toBe(false);
    expect(getPowerPanel(destination.arrived).fruit.offer).toBe(true);
    const dueling = startDuel(destination.arrived);
    expect(dueling.pendingEvent?.id).toBe("training-duel");
    expect(getPowerPanel(dueling).fruit.action.blockReason).toMatch(
      /rencontre/,
    );
    expect(eatFruit(dueling, "lien")).toBe(dueling);
  });

  it.each([
    ["lien", "Fruit des Nœuds", "Paramecia"],
    ["pelage", "Fruit de la Marmotte", "Zoan"],
    ["brume", "Fruit de la Brume", "Logia"],
  ] as const)(
    "consomme une fois le fruit %s et le conserve en mer",
    (id, name, family) => {
      const { arrived } = destination;
      expect(getPowerPanel(arrived).fruit.choices).toContainEqual(
        expect.objectContaining({
          id,
          name,
          family,
          effect: expect.any(String),
        }),
      );
      const consumed = roundTrip(eatFruit(arrived, id));
      expect(clock(consumed)).toBe(clock(arrived) + 1);
      expect(consumed.turn).toBe(arrived.turn + 1);
      expect(consumed.random).toBe(arrived.random);
      expect(consumed.stats).toEqual(arrived.stats);
      expect(consumed.journal[0].text).toContain(name);
      expect(consumed.journal[0].text).toContain("perdez la faculté de nager");
      for (const fruit of getPowerPanel(consumed).fruit.choices)
        expect(eatFruit(consumed, fruit.id)).toBe(consumed);
      const returned = roundTrip(sail(consumed, jaya.id));
      expect(getPowerPanel(returned).fruit.active).toBe(id);
      expect(getPowerPanel(returned).fruit.offer).toBe(false);
    },
  );

  it("refuse les identifiants étrangers et les fruits multiples dans une sauvegarde", () => {
    const valid = eatFruit(destination.arrived, "brume");
    for (const fruit of ["constructor", ["lien", "pelage"], null]) {
      expect(isFruitId(fruit)).toBe(false);
      expect(isGameState({ ...valid, powers: { fruit } })).toBe(false);
    }
    expect(
      isGameState({ ...valid, powers: { fruit: "brume", haki: null } }),
    ).toBe(false);
  });
});

describe("l’apprentissage du Haki", () => {
  it("attend le Cap des Jumeaux et rend les conditions visibles", () => {
    const newGame = roundTrip(start());
    expect(getPowerPanel(newGame).haki).toMatchObject({
      level: 0,
      action: { blockReason: expect.stringMatching(/Grand Line/) },
    });
    expect(trainHaki(newGame)).toBe(newGame);
    expect(
      isGameState({
        ...newGame,
        powers: { haki: { level: 1, lastTrainingDay: 1 } },
      }),
    ).toBe(false);

    const cape = reachCape();
    const tired = { ...cape, stats: { ...cape.stats, energy: 13 } };
    expect(getPowerPanel(tired).haki.action.blockReason).toMatch(
      /Énergie insuffisante/,
    );
    expect(trainHaki(tired)).toBe(tired);
    const hurt = { ...cape, stats: { ...cape.stats, health: 11 } };
    expect(getPowerPanel(hurt).haki.action.blockReason).toMatch(
      /Santé trop faible/,
    );
    expect(trainHaki(hurt)).toBe(hurt);
    const dueling = startDuel(cape);
    expect(getPowerPanel(dueling).haki.action.blockReason).toMatch(/rencontre/);
    expect(trainHaki(dueling)).toBe(dueling);
  });

  it("progresse une fois par jour de départ, avec le coût annoncé et la reprise JSON", () => {
    const cape = performActivity(reachCape(), "rest");
    const plan = getPowerPanel(cape).haki.action;
    expect(plan).toMatchObject({
      label: "Éveiller le Haki de l’observation",
      cost: { hours: 3, energy: 14, coins: 0 },
      blockReason: null,
    });
    const observation = roundTrip(trainHaki(cape));
    expect(observation.powers?.haki).toEqual({
      level: 1,
      lastTrainingDay: cape.day,
    });
    expect(clock(observation)).toBe(clock(cape) + plan.cost.hours);
    expect(observation.stats.energy).toBe(cape.stats.energy - plan.cost.energy);
    expect(observation.stats.coins).toBe(cape.stats.coins);
    expect(observation.random).toBe(cape.random);
    expect(observation.day).toBe(cape.day);
    expect(getPowerPanel(observation).haki.action.blockReason).toMatch(
      /autre jour/,
    );
    expect(trainHaki(observation)).toBe(observation);

    let nextDay = observation;
    for (let rest = 0; nextDay.day === observation.day && rest < 4; rest++)
      nextDay = performActivity(nextDay, "rest");
    expect(nextDay.day).toBeGreaterThan(observation.day);
    expect(getPowerPanel(nextDay).haki.action.label).toBe(
      "Apprendre le Haki de l’armement",
    );
    const armament = roundTrip(trainHaki(nextDay));
    expect(armament.powers?.haki).toEqual({
      level: 2,
      lastTrainingDay: nextDay.day,
    });
    expect(getPowerPanel(armament).haki.action.blockReason).toMatch(
      /deux formes/,
    );
    expect(trainHaki(armament)).toBe(armament);
    expect(
      isGameState({
        ...armament,
        powers: { haki: { level: 2, lastTrainingDay: 1 } },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...armament,
        powers: { haki: { level: 2, lastTrainingDay: armament.day + 1 } },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...armament,
        powers: { haki: { level: 3, lastTrainingDay: nextDay.day } },
      }),
    ).toBe(false);
  });

  it("distingue la journée de départ de la fin d’une séance après minuit", () => {
    let cape = reachCape();
    const firstDay = cape.day;
    while (cape.hour < 22 && cape.day === firstDay)
      cape = performActivity(cape, "rest");
    expect(cape.hour).toBeGreaterThanOrEqual(22);
    expect(cape.day).toBe(firstDay);
    const nextMorning = roundTrip(trainHaki(cape));
    expect(nextMorning.day).toBe(firstDay + 1);
    expect(nextMorning.powers?.haki?.lastTrainingDay).toBe(firstDay);
    expect(getPowerPanel(nextMorning).haki.action.blockReason).toBeNull();
  });
});
