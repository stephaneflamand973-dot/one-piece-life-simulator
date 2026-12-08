import { describe, expect, it } from "vitest";
import { decodeSave, encodeSave } from "../storage";
import {
  isGameState,
  performActivity,
  resolveEvent,
  startDuel,
  startGame,
  travel,
} from ".";
import {
  attuneGift,
  getGiftPanel,
  getWindGiftDiscount,
  invokeGift,
  consumeWindGift,
} from "./gifts";
import type { GameState, GiftId, WorldConfig } from "./model";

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

function discover(state: GameState) {
  const arrived = travel(state, state.islands[1].id);
  return arrived.pendingEvent
    ? resolveEvent(arrived, arrived.pendingEvent.choices[0].id)
    : arrived;
}

describe("dons de l’Aube", () => {
  it("débloque le choix à la première nouvelle escale et garde l’état si le choix échoue", () => {
    const initial = begin();
    expect(getGiftPanel(initial)).toMatchObject({
      unlocked: false,
      discovered: 1,
      requiredDiscoveries: 2,
      selected: null,
      invoke: null,
      readyForTravel: false,
    });
    expect(attuneGift(initial, "echo")).toBe(initial);
    expect(invokeGift(initial)).toBe(initial);

    const arrived = discover(initial);
    expect(getGiftPanel(arrived).attune.blockReason).toBeNull();
    expect(getGiftPanel(arrived).choices.map(({ id }) => id)).toEqual([
      "winds",
      "spring",
      "echo",
    ]);
    expect(attuneGift(arrived, "constructor" as GiftId)).toBe(arrived);
    const chosen = attuneGift(arrived, "spring");
    expect(chosen.gift).toEqual({ id: "spring", attunedDay: arrived.day });
    expect(chosen.hour).toBe(arrived.hour + 1);
    expect(chosen.stats).toEqual(arrived.stats);
    expect(chosen.random).toBe(arrived.random);
    expect(chosen.journal[0].title).toBe("Don choisi");
    expect(attuneGift(chosen, "spring")).toBe(chosen);
    expect(attuneGift(chosen, "winds")).toBe(chosen);
    expect(getGiftPanel(chosen).attune.blockReason).toMatch(/prochain jour/);
  });

  it("prévoit la récupération de la Source claire et refuse de dépenser l’invocation à plein", () => {
    const chosen = attuneGift(discover(begin()), "spring");
    const full = {
      ...chosen,
      stats: { ...chosen.stats, health: 100, energy: 100 },
    };
    expect(getGiftPanel(full).invoke?.blockReason).toMatch(/maximum/);
    expect(invokeGift(full)).toBe(full);

    const wounded = {
      ...chosen,
      stats: { ...chosen.stats, health: 96, energy: 94 },
    };
    expect(getGiftPanel(wounded).invoke).toMatchObject({
      label: "Puiser à la source",
      cost: { hours: 1, energy: 0, coins: 0 },
      blockReason: null,
      effects: [
        { stat: "health", min: 4, max: 4 },
        { stat: "energy", min: 6, max: 6 },
      ],
    });
    const recovered = invokeGift(wounded);
    expect(recovered.stats).toMatchObject({ health: 100, energy: 100 });
    expect(recovered.gift?.usedOnDay).toBe(wounded.day);
    expect(recovered.random).toBe(wounded.random);
    expect(recovered.journal[0].title).toBe("Puiser à la source");
    expect(getGiftPanel(recovered).usedToday).toBe(true);
    expect(invokeGift(recovered)).toBe(recovered);
  });

  it("applique le rythme et la difficulté à la Mémoire des pierres sans dépasser les plafonds", () => {
    const arrived = discover(begin({ difficulty: "survival", pace: "fast" }));
    const chosen = attuneGift(arrived, "echo");
    expect(chosen.hour).toBe(arrived.hour + 2);
    expect(getGiftPanel(chosen).invoke?.cost).toEqual({
      hours: 3,
      energy: 13,
      coins: 0,
    });
    const tired = { ...chosen, stats: { ...chosen.stats, energy: 12 } };
    expect(getGiftPanel(tired).invoke?.blockReason).toMatch(/Énergie/);
    expect(invokeGift(tired)).toBe(tired);

    const prepared = {
      ...chosen,
      stats: { ...chosen.stats, energy: 40, skill: 98, reputation: 99 },
    };
    expect(getGiftPanel(prepared).invoke?.effects).toEqual([
      { stat: "energy", min: -13, max: -13 },
      { stat: "skill", min: 2, max: 2 },
      { stat: "reputation", min: 1, max: 1 },
    ]);
    const activated = invokeGift(prepared);
    expect(activated.stats).toMatchObject({
      energy: 27,
      skill: 100,
      reputation: 100,
    });
    expect(activated.journal[0].title).toBe("Écouter les pierres");
  });

  it("bloque le choix et l’usage lorsqu’une rencontre ou un duel attend une décision", () => {
    const arrived = discover(begin());
    const chosen = attuneGift(arrived, "spring");
    const situation = [performActivity(chosen, "explore"), startDuel(chosen)];
    for (const busy of situation) {
      expect(busy.pendingEvent).not.toBeNull();
      expect(getGiftPanel(busy).attune.blockReason).toMatch(/rencontre/);
      expect(getGiftPanel(busy).invoke?.blockReason).toMatch(/rencontre/);
      expect(invokeGift(busy)).toBe(busy);
      expect(attuneGift(busy, "echo")).toBe(busy);
    }
    const winds = attuneGift(arrived, "winds");
    const busy = startDuel(winds);
    expect(consumeWindGift(busy)).toBe(busy);
  });

  it("conserve le quota au changement de don et retient le jour d’invocation à minuit", () => {
    const chosen = attuneGift(discover(begin()), "spring");
    const late = { ...chosen, day: 2, hour: 23 };
    const used = invokeGift(late);
    expect(used.day).toBe(3);
    expect(used.hour).toBe(0);
    expect(used.gift?.usedOnDay).toBe(2);
    expect(getGiftPanel(used).usedToday).toBe(false);

    const later = { ...chosen, day: 2, hour: 8 };
    const depleted = invokeGift(later);
    const switched = attuneGift(depleted, "winds");
    expect(switched.gift).toEqual({ id: "winds", attunedDay: 2, usedOnDay: 2 });
    expect(switched.journal[0].title).toBe("Don changé");
    expect(getWindGiftDiscount(switched)).toBe(0);
    expect(consumeWindGift(switched)).toBe(switched);
    const tomorrow = { ...switched, day: 3 };
    expect(getGiftPanel(tomorrow).readyForTravel).toBe(true);
  });

  it("indique un usage passif, sans tour supplémentaire ni invocation manuelle", () => {
    const arrived = discover(begin());
    expect(consumeWindGift(arrived)).toBe(arrived);
    const chosen = attuneGift(arrived, "winds");
    expect(getGiftPanel(chosen)).toMatchObject({
      invoke: null,
      readyForTravel: true,
      usedToday: false,
    });
    expect(invokeGift(chosen)).toBe(chosen);
    expect(getWindGiftDiscount(chosen)).toBe(8);
    const used = consumeWindGift(chosen);
    expect(used.gift).toEqual({
      id: "winds",
      attunedDay: chosen.day,
      usedOnDay: chosen.day,
    });
    expect(used.turn).toBe(chosen.turn);
    expect(used.stats).toBe(chosen.stats);
    expect(getGiftPanel(used)).toMatchObject({
      readyForTravel: false,
      usedToday: true,
    });
    expect(consumeWindGift(used)).toBe(used);
  });

  it("accepte la sauvegarde antérieure et ne charge que des données de don possibles", () => {
    const initial = begin();
    const arrived = discover(initial);
    const state = invokeGift(attuneGift(arrived, "spring"));
    expect(decodeSave(encodeSave(initial))).toEqual(initial);
    expect(decodeSave(encodeSave(arrived))).toEqual(arrived);
    expect(decodeSave(encodeSave(state))).toEqual(state);
    expect(
      isGameState({ ...initial, gift: { ...state.gift, attunedDay: 1 } }),
    ).toBe(false);
    for (const gift of [
      null,
      { id: "constructor", attunedDay: 1 },
      { id: "winds", attunedDay: 0 },
      { id: "winds", attunedDay: 1.5 },
      { id: "winds", attunedDay: 1, usedOnDay: state.day + 1 },
      { id: "winds", attunedDay: state.day + 1 },
      { id: "echo", attunedDay: 1, usedOnDay: "1" },
    ]) {
      expect(isGameState({ ...state, gift })).toBe(false);
    }
  });
});
