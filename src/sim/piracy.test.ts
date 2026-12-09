import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import { isGameState, resolveEvent, startDuel, startGame, travel } from ".";
import type { GameState, WorldConfig } from "./model";
import {
  foundPirateCrew,
  getPiratePanel,
  getPiratePatrolChance,
  isPirateCareer,
  performPirateExpedition,
  recruitPirate,
} from "./piracy";

function begin(world: Partial<WorldConfig> = {}, career = "Pirate") {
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
      career,
      temperament: "Curieuse",
      ambition: "Dessiner les côtes",
      appearance: "Une veste bleue",
    },
  );
}

function found(state = begin()) {
  return foundPirateCrew(state, "L’Étoile du matin", "Courant libre");
}

function panel(state: GameState) {
  const pirate = getPiratePanel(state);
  if (!pirate) throw new Error("Une carrière Pirate est attendue.");
  return pirate;
}

function expedition(state: GameState, id: "treasure" | "rival") {
  const plan = panel(state).expeditions.find((choice) => choice.id === id);
  if (!plan) throw new Error(`L’expédition « ${id} » est attendue.`);
  return plan;
}

function sail(state: GameState, destinationId: string): GameState {
  const arrived = travel(state, destinationId);
  const choice = arrived.pendingEvent?.choices.at(-1);
  return choice ? resolveEvent(arrived, choice.id) : arrived;
}

describe("carrière pirate et pavillon", () => {
  it("reconnaît la carrière sans tenir compte de la casse et normalise le nom du pavillon", () => {
    expect(isPirateCareer("  pIrAtE  ")).toBe(true);
    expect(isPirateCareer("Chasseur de pirates")).toBe(false);
    const initial = begin({ pace: "fast" }, "  pIrAtE  ");
    expect(panel(initial)).toMatchObject({
      crew: null,
      found: { cost: { hours: 3, energy: 0, coins: 10 }, blockReason: null },
    });
    const state = foundPirateCrew(initial, "  Les Albatros  ", "  Aurore  ");
    expect(state.hour).toBe(initial.hour + 3);
    expect(state.turn).toBe(initial.turn + 1);
    expect(state.stats.coins).toBe(initial.stats.coins - 10);
    expect(state.stats.energy).toBe(initial.stats.energy);
    expect(state.random).toBe(initial.random);
    expect(state.piracy).toEqual({
      crewName: "Les Albatros",
      shipName: "Aurore",
      recruited: [],
      bounty: 0,
      expeditions: 0,
    });
    expect(panel(state).crew).toMatchObject({
      crewName: "Les Albatros",
      members: [],
    });
    expect(found(state)).toBe(state);
  });

  it("refuse les noms invalides, la fondation hors carrière et les actions en rencontre", () => {
    const initial = begin();
    for (const invalid of [
      "",
      " X ",
      "X".repeat(33),
      "Nom\u0000invalide",
      "Nom\ninvalide",
    ]) {
      expect(foundPirateCrew(initial, invalid, "Aurore")).toBe(initial);
      expect(foundPirateCrew(initial, "Les Albatros", invalid)).toBe(initial);
    }
    const citizen = begin({}, "Cartographe");
    expect(getPiratePanel(citizen)).toBeNull();
    expect(found(citizen)).toBe(citizen);
    expect(recruitPirate(citizen)).toBe(citizen);
    expect(performPirateExpedition(citizen, "treasure")).toBe(citizen);
    expect(recruitPirate(initial)).toBe(initial);
    expect(performPirateExpedition(initial, "rival")).toBe(initial);

    const poor = { ...initial, stats: { ...initial.stats, coins: 9 } };
    expect(panel(poor).found.blockReason).not.toBeNull();
    expect(found(poor)).toBe(poor);
    const injured = { ...initial, stats: { ...initial.stats, health: 11 } };
    expect(panel(injured).found.blockReason).not.toBeNull();
    expect(found(injured)).toBe(injured);

    const busy = startDuel(initial);
    expect(busy.pendingEvent).not.toBeNull();
    expect(panel(busy).found.blockReason).not.toBeNull();
    expect(found(busy)).toBe(busy);
    const busyCaptain = startDuel(found(initial));
    expect(busyCaptain.pendingEvent).not.toBeNull();
    expect(recruitPirate(busyCaptain)).toBe(busyCaptain);
    expect(performPirateExpedition(busyCaptain, "treasure")).toBe(busyCaptain);
  });

  it("recrute une seule personne par escale et plafonne le bonus du groupe à trois recrues", () => {
    const funded = found();
    let state: GameState = {
      ...funded,
      stats: { ...funded.stats, coins: 100 },
    };
    expect(state.islands.map(({ id }) => id)).toContain("loguetown");
    const ports = [
      ...state.islands.slice(0, 3).map(({ id }) => id),
      "loguetown",
    ];
    for (const [index, port] of ports.entries()) {
      if (state.location !== port) state = sail(state, port);
      expect(state.location).toBe(port);
      const candidate = panel(state).recruit;
      expect(candidate).toMatchObject({
        cost: { hours: 2, energy: 0, coins: 8 },
        blockReason: null,
      });
      const before = state;
      state = recruitPirate(before);
      expect(state.piracy?.recruited).toEqual(ports.slice(0, index + 1));
      expect(state.stats.coins).toBe(before.stats.coins - 8);
      expect(state.turn).toBe(before.turn + 1);
      expect(state.random).toBe(before.random);
      expect(recruitPirate(state)).toBe(state);
      expect(panel(state).crew?.members).toContainEqual({
        name: candidate?.name,
        role: candidate?.role,
      });
    }
    const numberOfNames = new Set(
      panel(state).crew?.members.map(({ name }) => name),
    ).size;
    expect(numberOfNames).toBe(4);
    expect(expedition(state, "treasure").effects).toEqual([
      { stat: "energy", min: -21, max: -21 },
      { stat: "skill", min: 2, max: 2 },
      { stat: "reputation", min: 3, max: 3 },
      { stat: "coins", min: 34, max: 34 },
    ]);
  });

  it.each([
    {
      id: "treasure",
      hours: 6,
      energy: 26,
      coins: 22,
      skill: 2,
      reputation: 0,
      bounty: 100_000,
    },
    {
      id: "rival",
      hours: 5,
      energy: 30,
      coins: 0,
      skill: 4,
      reputation: 4,
      bounty: 250_000,
    },
  ] as const)(
    "applique les coûts et les prévisions de l’expédition $id au rythme du monde",
    ({ id, hours, energy, coins, skill, reputation, bounty }) => {
      const state = found(begin({ pace: "fast", difficulty: "survival" }));
      const plan = expedition(state, id);
      expect(plan.blockReason).toBeNull();
      expect(plan.cost).toEqual({ hours, energy, coins: 0 });
      expect(plan.bountyGain).toBe(bounty);
      const tired = { ...state, stats: { ...state.stats, energy: energy - 1 } };
      expect(expedition(tired, id).blockReason).not.toBeNull();
      expect(performPirateExpedition(tired, id)).toBe(tired);

      const after = performPirateExpedition(state, id);
      expect(after.hour).toBe(state.hour + hours);
      expect(after.turn).toBe(state.turn + 1);
      expect(after.random).toBe(state.random);
      expect(after.careerPractice).toBe((state.careerPractice ?? 0) + 1);
      expect(after.piracy).toMatchObject({
        bounty,
        expeditions: 1,
        lastExpeditionDay: state.day,
      });
      expect(after.stats).toMatchObject({
        energy: state.stats.energy - energy,
        coins: state.stats.coins + coins,
        skill: state.stats.skill + skill,
        reputation: state.stats.reputation + reputation,
      });
      for (const { stat, min, max } of plan.effects) {
        expect(after.stats[stat] - state.stats[stat]).toBe(min);
        expect(min).toBe(max);
      }
      expect(expedition(after, "treasure").blockReason).not.toBeNull();
      expect(performPirateExpedition(after, "rival")).toBe(after);
    },
  );

  it("partage le quota du jour de départ même quand l’expédition franchit minuit", () => {
    const then = { ...found(), hour: 22 };
    const after = performPirateExpedition(then, "treasure");
    expect(after).toMatchObject({
      day: 2,
      hour: 2,
      piracy: { lastExpeditionDay: 1 },
    });
    expect(expedition(after, "rival").blockReason).toBeNull();
    const next = performPirateExpedition(after, "rival");
    expect(next.piracy).toMatchObject({
      bounty: 350_000,
      expeditions: 2,
      lastExpeditionDay: 2,
    });
    expect(performPirateExpedition(next, "treasure")).toBe(next);
  });

  it("déclenche les paliers de patrouille et borne le montant annoncé de la prime", () => {
    const captain = found();
    const treasure = performPirateExpedition(captain, "treasure");
    expect(getPiratePatrolChance(treasure)).toBe(0);
    let notorious = captain;
    for (let day = 1; day <= 4; day += 1) {
      notorious = performPirateExpedition(
        { ...notorious, day, stats: { ...notorious.stats, energy: 100 } },
        "rival",
      );
      expect(getPiratePatrolChance(notorious)).toBe(day === 4 ? 0.3 : 0.15);
      expect(panel(notorious).crew?.patrolChance).toBe(
        getPiratePatrolChance(notorious),
      );
    }
    expect(notorious.piracy?.bounty).toBe(1_000_000);

    const piracy = notorious.piracy;
    if (!piracy) throw new Error("Un pavillon pirate est attendu.");
    const closeToCap = {
      ...notorious,
      day: 10_000,
      piracy: { ...piracy, bounty: 999_950_000, expeditions: 4_001 },
    };
    expect(expedition(closeToCap, "rival").bountyGain).toBe(50_000);
    const capped = performPirateExpedition(closeToCap, "rival");
    expect(capped.piracy?.bounty).toBe(1_000_000_000);
    expect(
      expedition({ ...capped, day: capped.day + 1 }, "rival").bountyGain,
    ).toBe(0);
  });

  it("relit les sauvegardes sans pavillon et refuse un équipage ou une prime incohérents", () => {
    const old = begin({}, "Capitaine");
    const formerPirate = {
      ...old,
      character: { ...old.character, career: "Pirate" },
    };
    expect(formerPirate.islands.map(({ id }) => id)).not.toContain("loguetown");
    expect(decodeSave(encodeSave(formerPirate))).toEqual(formerPirate);
    const initial = begin();
    expect(decodeSave(encodeSave(initial))).toEqual(initial);
    const state = performPirateExpedition(
      recruitPirate(found(initial)),
      "rival",
    );
    const piracy = state.piracy;
    if (!piracy) throw new Error("Un pavillon pirate est attendu.");
    expect(decodeSave(encodeSave(state))).toEqual(state);
    expect(
      isGameState({
        ...state,
        character: { ...state.character, career: "Médecin" },
      }),
    ).toBe(false);
    for (const changes of [
      { crewName: " Nom avec des espaces " },
      { shipName: "Null\u0000" },
      { recruited: [state.location, state.location] },
      { recruited: [state.islands[1].id] },
      { bounty: -1 },
      { bounty: 250_001 },
      { bounty: 1_000_000_001 },
      { expeditions: 2 },
      { lastExpeditionDay: state.day + 1 },
      { lastExpeditionDay: undefined },
    ]) {
      expect(isGameState({ ...state, piracy: { ...piracy, ...changes } })).toBe(
        false,
      );
    }
  });
});
