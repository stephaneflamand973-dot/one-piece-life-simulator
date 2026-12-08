import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  getDuelPreview,
  getEventChoiceForecast,
  isGameState,
  performActivity,
  playDuelRound,
  resolveEvent,
  startDuel,
  startGame,
  travel,
  type GameState,
  type WorldConfig,
} from ".";

function begin(world: Partial<WorldConfig> = {}, career = "Duelliste") {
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

function active(state: GameState) {
  const { active } = getDuelPreview(state);
  if (!active) throw new Error("Un duel actif est attendu.");
  return active;
}

function actionFor(
  state: GameState,
  result: ReturnType<typeof active>["actions"][number]["result"],
) {
  const action = active(state).actions.find(
    (action) => action.result === result,
  );
  if (!action) throw new Error(`Une action « ${result} » est attendue.`);
  return action;
}

describe("duels d’entraînement", () => {
  it("reproduit les intentions de chaque manche sans consommer le hasard des rencontres", () => {
    function intentions(seed: string, random = 0) {
      let state = startDuel({ ...begin({ seed }), random });
      const forecast = [];
      for (let round = 1; round <= 3; round += 1) {
        const { intention, actions } = active(state);
        forecast.push(intention);
        expect(actions.map(({ result }) => result).sort()).toEqual([
          "point",
          "rival",
          "tie",
          "withdraw",
        ]);
        state = playDuelRound(state, actionFor(state, "tie").id);
      }
      expect(state.random).toBe(random);
      return forecast;
    }

    expect(intentions("AUBE-271", 16)).toEqual(intentions("AUBE-271", 8));
    expect(intentions("AUBE-271")).not.toEqual(intentions("DUNE-157"));
  });

  it.each([
    {
      result: "point",
      title: "Duel remporté",
      skill: 5,
      reputation: 5,
      morale: 4,
    },
    {
      result: "tie",
      title: "Duel à égalité",
      skill: 3,
      reputation: 2,
      morale: 0,
    },
    {
      result: "rival",
      title: "Duel perdu",
      skill: 2,
      reputation: 0,
      morale: -4,
    },
  ] as const)(
    "applique les prévisions et récompenses de « $title »",
    ({ result, title, skill, reputation, morale }) => {
      const initial = begin();
      let state = startDuel(initial);
      expect(state).toMatchObject({
        day: 1,
        hour: 9,
        turn: 1,
        stats: initial.stats,
      });
      expect(state.journal[0].title).toBe("Duel d’entraînement commencé");

      for (let round = 1; round <= 3; round += 1) {
        expect(active(state)).toMatchObject({
          round,
          playerScore: result === "point" ? round - 1 : 0,
          rivalScore: result === "rival" ? round - 1 : 0,
        });
        expect(state.careerPractice).toBeUndefined();
        const action = actionFor(state, result);
        expect(action.blockReason).toBeNull();
        expect(getEventChoiceForecast(state, action.id)).toEqual(
          action.effects,
        );
        const after = resolveEvent(state, action.id);
        expect(after.hour).toBe(state.hour + 1);
        expect(after.stats.energy).toBe(
          state.stats.energy - action.cost.energy,
        );
        for (const { stat, min, max } of action.effects) {
          expect(after.stats[stat] - state.stats[stat]).toBe(min);
          expect(min).toBe(max);
        }
        state = after;
      }

      expect(state).toMatchObject({
        hour: 12,
        turn: 4,
        pendingEvent: null,
        careerPractice: 1,
      });
      expect(state.journal[0].title).toBe(title);
      expect(state.stats).toMatchObject({
        health: initial.stats.health,
        coins: initial.stats.coins,
        skill: initial.stats.skill + skill,
        reputation: initial.stats.reputation + reputation,
        morale: initial.stats.morale + morale,
      });
      expect(playDuelRound(state, "withdraw")).toBe(state);
    },
  );

  it("bloque le départ selon l’état du joueur, laisse le retrait ouvert et rouvre le lendemain", () => {
    const initial = begin({ difficulty: "survival", pace: "fast" });
    const lowEnergy = { ...initial, stats: { ...initial.stats, energy: 10 } };
    expect(getDuelPreview(lowEnergy).start.blockReason).toMatch(/Énergie/);
    expect(startDuel(lowEnergy)).toBe(lowEnergy);
    const lowHealth = { ...initial, stats: { ...initial.stats, health: 11 } };
    expect(getDuelPreview(lowHealth).start.blockReason).toMatch(/santé/);
    expect(startDuel(lowHealth)).toBe(lowHealth);
    const pending = performActivity(initial, "explore");
    expect(getDuelPreview(pending).start.blockReason).toMatch(/rencontre/);
    expect(startDuel(pending)).toBe(pending);

    const minimumEnergy = {
      ...initial,
      stats: { ...initial.stats, energy: 11 },
    };
    const entered = startDuel(minimumEnergy);
    const destination = entered.islands[1].id;
    expect(startDuel(entered)).toBe(entered);
    expect(performActivity(entered, "rest")).toBe(entered);
    expect(travel(entered, destination)).toBe(entered);
    expect(playDuelRound(entered, "constructor")).toBe(entered);
    expect(playDuelRound(entered, "press")).toBe(entered);

    const secondRound = playDuelRound(entered, "guard");
    expect(secondRound).toMatchObject({ hour: 12, stats: { energy: 0 } });
    expect(
      active(secondRound)
        .actions.filter(({ blockReason }) => !blockReason)
        .map(({ id }) => id),
    ).toEqual(["withdraw"]);
    const withdrawn = playDuelRound(secondRound, "withdraw");
    expect(withdrawn).toMatchObject({
      hour: 14,
      pendingEvent: null,
      stats: { energy: 0, morale: 70 },
    });
    expect(withdrawn.journal[0].title).toBe("Retrait du duel");
    expect(withdrawn.careerPractice).toBeUndefined();
    expect(startDuel(withdrawn)).toBe(withdrawn);
    const rested = performActivity(withdrawn, "rest");
    expect(rested.day).toBe(1);
    expect(getDuelPreview(rested).start.blockReason).toMatch(/aujourd’hui/);
    const tomorrow = performActivity(rested, "rest");
    expect(tomorrow.day).toBe(2);
    expect(startDuel(tomorrow).lastDuelDay).toBe(2);
  });

  it("recharge la manche et son score même après minuit et accepte les anciennes sauvegardes", () => {
    const initial = begin({}, "Cartographe");
    expect(decodeSave(encodeSave(initial))).toEqual(initial);
    const evening = performActivity(performActivity(initial, "rest"), "rest");
    const afterTrade = performActivity(evening, "trade");
    const entered = startDuel(afterTrade);
    expect(entered).toMatchObject({ day: 1, hour: 23, lastDuelDay: 1 });
    const first = playDuelRound(entered, actionFor(entered, "point").id);
    const restored = decodeSave(encodeSave(first));
    expect(restored).toMatchObject({ day: 2, hour: 0, lastDuelDay: 1 });
    expect(active(restored)).toEqual(active(first));
    expect(active(restored)).toMatchObject({
      round: 2,
      playerScore: 1,
      rivalScore: 0,
    });
    const second = playDuelRound(restored, actionFor(restored, "point").id);
    const finished = playDuelRound(second, actionFor(second, "point").id);
    expect(finished.careerPractice).toBeUndefined();
    expect(getDuelPreview(finished).start.blockReason).toBeNull();
  });

  it("refuse les dates, choix et scores corrompus dans une sauvegarde de duel", () => {
    const entered = startDuel(begin());
    const state = playDuelRound(entered, actionFor(entered, "point").id);
    const { pendingEvent } = state;
    expect(isGameState(state)).toBe(true);
    for (const lastDuelDay of [undefined, 0, 2, "1"]) {
      expect(isGameState({ ...state, lastDuelDay })).toBe(false);
    }
    for (const changes of [
      { round: 0 },
      { round: 3 },
      { playerScore: -1 },
      { rivalScore: 1 },
      { rivalScore: 0.5 },
      { id: "unknown" },
      { choices: [] },
    ]) {
      expect(
        isGameState({
          ...state,
          pendingEvent: { ...pendingEvent, ...changes },
        }),
      ).toBe(false);
    }
  });
});
