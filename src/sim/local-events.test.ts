import { beforeAll, describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  acquireDrumPose,
  caravanTravel,
  chartJaya,
  chartLittleGarden,
  chartLoguetown,
  chartNanohana,
  crossReverseMountain,
  getEventChoiceForecast,
  getSkyStatus,
  performActivity,
  performSkyAction,
  performWaterSevenAction,
  prepareAlabastaRoute,
  resolveEvent,
  startGame,
  studyJaya,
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
  waterSeven,
  whiskyPeak,
} from "./content";
import type { EventId } from "./model";
import { portClock } from "./turn";

const roundTrip = (state: GameState) => decodeSave(encodeSave(state));

function rested(state: GameState): GameState {
  return performActivity(performActivity(state, "rest"), "rest");
}

function settle(state: GameState): GameState {
  const choice = state.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(state, choice.id) : state;
}

function sail(state: GameState, destination: string): GameState {
  const arrival = travel(rested(state), destination);
  expect(arrival.location).toBe(destination);
  return settle(arrival);
}

function reachLocalEscales() {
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
  let provisioned = start;
  for (let shift = 0; shift < 4; shift += 1) {
    provisioned = settle(performActivity(rested(provisioned), "work"));
  }
  const eastBlue = sail(provisioned, "relais-souffle");
  const loguetown = sail(chartLoguetown(eastBlue), "loguetown");
  const cape = settle(crossReverseMountain(loguetown));
  const whisky = sail(cape, whiskyPeak.id);
  const garden = sail(chartLittleGarden(whisky), littleGarden.id);
  const drum = sail(acquireDrumPose(rested(garden)), drumIsland.id);
  const coast = sail(chartNanohana(drum), nanohana.id);
  const desert = caravanTravel(
    rested(prepareAlabastaRoute(coast, "relays")),
    alubarna.id,
  );
  const backToCoast = caravanTravel(rested(desert), nanohana.id);
  const atJaya = sail(chartJaya(backToCoast), jaya.id);
  const dossier = studyJaya(studyJaya(atJaya, "currents"), "witnesses");
  const prepared = performSkyAction(rested(dossier), "prepare");
  const departure = getSkyStatus(prepared).hoursUntilCurrent
    ? performSkyAction(prepared, "wait")
    : prepared;
  const skypiea = performSkyAction(departure, "ascend");
  const surveyed = performSkyAction(skypiea, "survey");
  const returned = performSkyAction(surveyed, "descend");
  const charted = performWaterSevenAction(returned, "chart");
  return {
    alubarna: desert,
    "drum-island": drum,
    jaya: atJaya,
    "little-garden": garden,
    skypiea,
    "water-seven": sail(charted, waterSeven.id),
  };
}

const locations = [
  {
    id: "skypiea",
    work: /ballots de nuage/,
    explore: /mer de nuages/,
    eventIds: ["sky-beacon", "sky-pontoons", "sky-market"],
  },
  {
    id: "alubarna",
    work: /décharger les caravanes/,
    explore: /escaliers d’Alubarna/,
    eventIds: ["desert-jar", "desert-markers", "desert-banquet"],
  },
  {
    id: "drum-island",
    work: /du hameau jusqu’au refuge/,
    explore: /piquets du col enneigé/,
    eventIds: ["drum-trail", "drum-stove", "drum-mail"],
  },
  {
    id: "little-garden",
    work: /les caisses jusqu’aux abris/,
    explore: /fougères géantes/,
    eventIds: ["garden-ravine", "garden-tracks", "garden-camp"],
  },
  {
    id: "water-seven",
    work: /quai du chantier/,
    explore: /canaux jusqu’aux écluses/,
    eventIds: ["water-seven-laguna", "water-seven-train", "water-seven-yagara"],
  },
] as const satisfies readonly {
  id: keyof ReturnType<typeof reachLocalEscales>;
  work: RegExp;
  explore: RegExp;
  eventIds: readonly EventId[];
}[];

let escales: ReturnType<typeof reachLocalEscales>;

beforeAll(() => {
  escales = reachLocalEscales();
});

describe("les scènes des escales avancées", () => {
  it.each(locations)(
    "localise les activités à $id",
    ({ id, work, explore }) => {
      const state = rested(escales[id]);
      expect(state.location).toBe(id);
      const worked = performActivity(state, "work");
      const explored = performActivity(state, "explore");
      expect(worked.journal[0].text).toMatch(work);
      expect(explored.journal[0].text).toMatch(explore);
      expect(performActivity(roundTrip(state), "explore")).toEqual(explored);
    },
  );

  it.each(locations)(
    "garde la variété, le choix et ses effets après rechargement à $id",
    ({ id, eventIds }) => {
      let state = escales[id];
      let previous: string | undefined;
      const seen = new Set<string>();
      for (let attempt = 0; attempt < 12; attempt += 1) {
        state = roundTrip(performActivity(rested(state), "explore"));
        const event = state.pendingEvent!;
        expect(eventIds).toContain(event.id);
        expect(event.id).not.toBe(previous);
        previous = event.id;
        seen.add(event.id);

        expect(event.choices).toHaveLength(2);
        const [firstResult] = event.choices.map((choice) => {
          const forecasts = getEventChoiceForecast(state, choice.id);
          if (choice === event.choices[0] || id === waterSeven.id)
            expect(forecasts.length).toBeGreaterThan(0);
          const resolved = resolveEvent(state, choice.id);
          expect(resolved.pendingEvent).toBeNull();
          expect(resolved.journal[0].title).toBe(event.title);
          expect(portClock(resolved.day, resolved.hour)).toBe(
            portClock(state.day, state.hour) + 1,
          );
          const expected = { ...state.stats };
          for (const { stat, min, max } of forecasts) {
            expect(min).toBe(max);
            expected[stat] += min;
          }
          expect(resolved.stats).toEqual(expected);
          expect(resolveEvent(resolved, choice.id)).toBe(resolved);
          return resolved;
        });
        const choice = event.choices[0];
        const experienced = {
          ...state,
          stats: { ...state.stats, morale: 100, reputation: 100, coins: 50 },
        };
        expect(
          getEventChoiceForecast(experienced, choice.id).find(
            ({ stat }) => stat === "coins",
          )?.min,
        ).toBeGreaterThan(0);
        state = roundTrip(firstResult);
      }
      expect(seen).toEqual(new Set(eventIds));
    },
  );

  it("retrouve le même incident au chantier après la reprise du service", () => {
    let state = escales["water-seven"];
    for (let shift = 0; shift < 30; shift += 1) {
      const before = rested(state);
      state = performActivity(before, "work");
      if (!state.pendingEvent) continue;
      expect(performActivity(roundTrip(before), "work")).toEqual(state);
      break;
    }
    expect(state.pendingEvent?.id).toMatch(/^water-seven-/);
  });

  it("conserve le journal et le groupe de rencontres ordinaires à Jaya", () => {
    const explored = performActivity(rested(escales.jaya), "explore");
    expect(explored.journal[0].text).toContain("sentiers côtiers");
    expect(["wreck", "surveyor", "festival"]).toContain(
      explored.pendingEvent?.id,
    );
  });

  it.each(["skypiea", "drum-island", "little-garden"] as const)(
    "reprend une sauvegarde avec une ancienne rencontre à %s",
    (id) => {
      const { title, text, choices } = events.festival;
      const legacy = roundTrip({
        ...escales[id],
        pendingEvent: {
          id: "festival",
          title,
          text,
          choices: choices.map(({ id, label }) => ({ id, label })),
        },
      });
      expect(resolveEvent(legacy, "music").journal[0].text).toContain(
        "Vous passez la soirée en musique",
      );
    },
  );
});
