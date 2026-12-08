import { describe, expect, it } from "vitest";
import {
  applyContactAction,
  getPortContact,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  travel,
  type GameState,
  type WorldConfig,
} from ".";

function initial(overrides: Partial<WorldConfig> = {}) {
  return startGame(
    {
      seed: "AUBE-271",
      climate: "temperate",
      difficulty: "balanced",
      pace: "normal",
      ...overrides,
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

function nextDay(state: GameState): GameState {
  let next = state;
  for (let rests = 0; rests < 6 && next.day === state.day; rests += 1) {
    next = performActivity(next, "rest");
  }
  return next;
}

function settle(state: GameState): GameState {
  return state.pendingEvent
    ? resolveEvent(state, state.pendingEvent.choices[1].id)
    : state;
}

describe("contacts portuaires", () => {
  it("fait progresser la confiance en travaillant avec un contact une fois par jour", () => {
    const start = initial();
    expect(getPortContact(start)).toMatchObject({
      name: "Mara",
      rank: "Inconnu",
      trust: 0,
      actions: {
        help: { cost: { hours: 2, energy: 8, coins: 0 }, blockReason: null },
        service: { blockReason: expect.stringContaining("Allié") },
      },
    });
    expect(applyContactAction(start, "service")).toBe(start);
    const helped = applyContactAction(start, "help");
    expect(helped).toMatchObject({
      hour: 10,
      turn: 1,
      stats: { energy: 75 },
      random: start.random,
    });
    expect(helped.journal[0].text).toContain("Confiance +1");
    expect(getPortContact(helped)).toMatchObject({
      trust: 1,
      rank: "Connaissance",
    });
    expect(applyContactAction(helped, "help")).toBe(helped);
    expect(getPortContact(helped).actions.help.blockReason).toMatch(/demain/);
    expect(
      applyContactAction(nextDay(helped), "help").portRelations?.[
        start.location
      ]?.trust,
    ).toBe(2);
  });

  it("offre un service après deux aides, avec une prévision plafonnée et une limite indépendante", () => {
    const helped = applyContactAction(initial(), "help");
    const ally = applyContactAction(nextDay(helped), "help");
    expect(getPortContact(ally)).toMatchObject({ rank: "Allié", trust: 2 });
    const offer = getPortContact(ally).actions.service;
    expect(offer.label).toBe("Partager un repas");
    expect(offer.effects).toEqual([
      { stat: "energy", min: 8, max: 8 },
      { stat: "morale", min: 1, max: 1 },
    ]);

    const served = applyContactAction(ally, "service");
    expect(served).toMatchObject({
      hour: ally.hour + 1,
      stats: { energy: 100 },
      random: ally.random,
    });
    expect(served.journal[0].title).toBe("Mara · Partager un repas");
    expect(served.portRelations?.[ally.location]).toEqual({
      trust: 2,
      lastHelpDay: 2,
      lastServiceDay: 2,
    });
    expect(isGameState(JSON.parse(JSON.stringify(served)))).toBe(true);
    expect(applyContactAction(served, "service")).toBe(served);
    expect(getPortContact(served).actions.service.blockReason).toMatch(
      /demain/,
    );

    const rested = nextDay(served);
    expect(getPortContact(rested).actions.service.blockReason).toMatch(
      /maximum/,
    );
    expect(applyContactAction(rested, "service")).toBe(rested);
    const trusted = applyContactAction(rested, "help");
    const friend = applyContactAction(nextDay(trusted), "help");
    const lowStats = {
      ...friend,
      stats: { ...friend.stats, energy: 60, morale: 60 },
    };
    expect(getPortContact(lowStats)).toMatchObject({ trust: 4, rank: "Ami" });
    expect(getPortContact(lowStats).actions.service.effects).toEqual([
      { stat: "energy", min: 18, max: 18 },
      { stat: "morale", min: 12, max: 12 },
    ]);
    expect(applyContactAction(friend, "help")).toBe(friend);
  });

  it("compte la journée au départ de l’action quand elle se termine après minuit", () => {
    const late = { ...initial(), hour: 23 };
    const helped = applyContactAction(late, "help");
    expect(helped).toMatchObject({ day: 2, hour: 1 });
    expect(helped.portRelations?.[late.location]?.lastHelpDay).toBe(1);
    expect(getPortContact(helped).actions.help.blockReason).toBeNull();
    const ally = applyContactAction(helped, "help");
    const lateAlly = { ...ally, hour: 23 };
    const served = applyContactAction(lateAlly, "service");
    expect(served).toMatchObject({ day: 3, hour: 0 });
    expect(served.portRelations?.[late.location]?.lastServiceDay).toBe(2);
  });

  it("conserve des progressions indépendantes par île au fil des traversées", () => {
    const start = initial();
    const helped = applyContactAction(start, "help");
    const destination = start.islands[1].id;
    const arrived = settle(travel(helped, destination));
    expect(getPortContact(arrived)).toMatchObject({
      trust: 0,
      rank: "Inconnu",
    });
    expect(getPortContact(arrived).name).not.toBe("Mara");
    const acquainted = applyContactAction(arrived, "help");
    expect(acquainted.portRelations?.[destination]?.trust).toBe(1);
    expect(acquainted.portRelations?.[start.location]?.trust).toBe(1);

    const home = settle(travel(acquainted, start.location));
    expect(getPortContact(home)).toMatchObject({ name: "Mara", trust: 1 });
    expect(isGameState(home)).toBe(true);
  });

  it("respecte les réglages de difficulté et de rythme, l’énergie, la santé et les événements", () => {
    const start = initial({ difficulty: "survival", pace: "fast" });
    expect(getPortContact(start).actions.help.cost).toEqual({
      hours: 3,
      energy: 13,
      coins: 0,
    });
    const exhausted = { ...start, stats: { ...start.stats, energy: 12 } };
    expect(getPortContact(exhausted).actions.help.blockReason).toMatch(
      /Énergie/,
    );
    expect(applyContactAction(exhausted, "help")).toBe(exhausted);

    const event = performActivity(start, "explore");
    expect(getPortContact(event).actions.help.blockReason).toMatch(/rencontre/);
    expect(applyContactAction(event, "help")).toBe(event);
    expect(applyContactAction(event, "service")).toBe(event);

    const injured = { ...start, stats: { ...start.stats, health: 0 } };
    expect(getPortContact(injured).actions.help.blockReason).toMatch(/santé/);
    expect(applyContactAction(injured, "help")).toBe(injured);
  });

  it("accepte une ancienne partie et rejette les relations incohérentes en entrée", () => {
    const start = initial();
    expect(isGameState(start)).toBe(true);
    const helped = applyContactAction(start, "help");
    expect(isGameState(JSON.parse(JSON.stringify(helped)))).toBe(true);
    for (const relation of [
      { trust: 5, lastHelpDay: 1 },
      { trust: 1, lastHelpDay: 2 },
      { trust: 1, lastHelpDay: 1, lastServiceDay: 1 },
      { trust: 1, lastHelpDay: 1.5 },
    ]) {
      expect(
        isGameState({
          ...helped,
          portRelations: { [start.location]: relation },
        }),
      ).toBe(false);
    }
    expect(
      isGameState({
        ...helped,
        portRelations: { [start.islands[1].id]: { trust: 1, lastHelpDay: 1 } },
      }),
    ).toBe(false);
    expect(isGameState({ ...start, portRelations: helped.portRelations })).toBe(
      false,
    );
  });
});
