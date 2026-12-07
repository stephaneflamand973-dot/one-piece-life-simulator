import { describe, expect, it } from "vitest";
import {
  activityBlockReason,
  getActivityCost,
  getTravelCost,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  travel,
  travelBlockReason,
  type Character,
  type GameState,
  type WorldConfig,
} from ".";

const world: WorldConfig = {
  seed: "estive-01",
  climate: "temperate",
  difficulty: "balanced",
  pace: "normal",
};
const character: Character = {
  name: "Sol Marin",
  age: 24,
  pronouns: "iel",
  origin: "Port-Écume",
  career: "Cartographe",
  temperament: "Curieux",
  ambition: "Tracer de nouvelles routes",
  appearance: "Un manteau indigo et des cheveux courts.",
};

function survive(state: GameState) {
  return state.pendingEvent
    ? resolveEvent(state, state.pendingEvent.choices[0].id)
    : state;
}

describe("génération et temps", () => {
  it("reconstruit l'archipel et les événements à partir de la même graine", () => {
    const first = startGame(world, character);
    const second = startGame(world, character);

    expect(first).toEqual(second);
    expect(first.islands).not.toEqual(
      startGame({ ...world, seed: "souris-77" }, character).islands,
    );
    expect(survive(performActivity(first, "explore"))).toEqual(
      survive(performActivity(second, "explore")),
    );
    expect(first.turn).toBe(0);
    expect(first.pendingEvent).toBeNull();
  });

  it("fait évoluer les coûts, le climat et la durée selon la configuration", () => {
    const normal = startGame(world, character);
    const storm = startGame(
      { ...world, climate: "harsh", difficulty: "survival", pace: "fast" },
      character,
    );

    expect(getActivityCost(storm, "explore").energy).toBeGreaterThan(
      getActivityCost(normal, "explore").energy,
    );
    expect(getTravelCost(storm).hours).toBeGreaterThan(
      getTravelCost(normal).hours,
    );
    expect(storm.islands[0].description).toContain("rafales froides");
    expect(performActivity(storm, "rest").hour).toBe(17);
  });

  it("passe au jour suivant et garde un journal borné, du plus récent au plus ancien", () => {
    const start = startGame(world, character);
    let next = start;
    for (let count = 0; count < 72; count += 1)
      next = performActivity(next, "rest");

    expect(next.day).toBe(19);
    expect(next.hour).toBe(8);
    expect(next.journal).toHaveLength(60);
    expect(next.journal[0]).toMatchObject({ id: "turn-72", day: 19, hour: 8 });
    expect(next.journal.at(-1)?.id).toBe("turn-13");
    expect(isGameState(next)).toBe(true);
    expect(start.journal).toHaveLength(1);
  });
});

describe("activités, traversées et décisions", () => {
  it("gagne des pièces au travail, consomme énergie et temps et applique les aptitudes du métier", () => {
    const merchant = startGame(world, { ...character, career: "Marchand" });
    const base = startGame(world, character);
    const after = performActivity(merchant, "work");
    const standardWork = performActivity(base, "work");

    expect(after.stats.coins - merchant.stats.coins).toBeGreaterThan(
      standardWork.stats.coins - base.stats.coins,
    );
    expect(after.stats.energy).toBe(
      merchant.stats.energy - getActivityCost(merchant, "work").energy,
    );
    expect(after.stats.morale).toBeLessThan(merchant.stats.morale);
    expect(after.hour).toBe(12);
    expect(performActivity(base, "train").stats.skill).toBeGreaterThan(
      base.stats.skill,
    );
  });

  it("permet toujours de récupérer et de retrouver un revenu après épuisement", () => {
    const first = startGame(world, character);
    const exhausted = {
      ...first,
      stats: { ...first.stats, coins: 0, health: 0, energy: 0, morale: 0 },
    };

    expect(activityBlockReason(exhausted, "work")).toBeTruthy();
    expect(performActivity(exhausted, "work")).toBe(exhausted);
    expect(activityBlockReason(exhausted, "rest")).toBeNull();

    const rested = performActivity(exhausted, "rest");
    expect(rested.stats.health).toBeGreaterThan(0);
    expect(rested.stats.energy).toBeGreaterThan(0);
    expect(rested.stats.morale).toBeGreaterThan(0);
    expect(performActivity(rested, "work").stats.coins).toBeGreaterThan(0);
  });

  it("achète des provisions avec un coût réel et bloque l'achat sans pièces", () => {
    const first = startGame(world, character);
    const after = performActivity(first, "trade");
    expect(after.stats.coins).toBe(
      first.stats.coins - getActivityCost(first, "trade").coins,
    );
    expect(after.stats.health).toBeGreaterThan(first.stats.health);
    expect(after.stats.reputation).toBeGreaterThan(first.stats.reputation);

    const broke = { ...first, stats: { ...first.stats, coins: 0 } };
    expect(activityBlockReason(broke, "trade")).toMatch(/Pièces insuffisantes/);
    expect(performActivity(broke, "trade")).toBe(broke);
  });

  it("décompte une traversée et empêche les destinations invalides ou déjà occupées", () => {
    const first = startGame(world, character);
    const destination = first.islands[1];
    const moved = travel(first, destination.id);
    const cost = getTravelCost(first);

    expect(travel(first, "île-inexistante")).toBe(first);
    expect(travel(first, first.location)).toBe(first);
    expect(travelBlockReason(first, first.location)).toBeTruthy();
    expect(moved.location).toBe(destination.id);
    expect(moved.visited).toEqual([first.location, destination.id]);
    expect(moved.stats.energy).toBe(first.stats.energy - cost.energy);
    expect(moved.stats.coins).toBe(first.stats.coins - cost.coins);
    expect(moved.hour).toBe(first.hour + cost.hours);
    expect(isGameState(moved)).toBe(true);
  });

  it("suspend les activités jusqu'à une décision d'événement avec des conséquences distinctes", () => {
    const started = startGame(world, character);
    const after = performActivity(started, "explore");

    expect(isGameState(after)).toBe(true);
    expect(after.pendingEvent?.choices).toHaveLength(2);
    expect(performActivity(after, "rest")).toBe(after);
    expect(travel(after, started.islands[1].id)).toBe(after);
    expect(resolveEvent(after, "incorrect")).toBe(after);

    const [first, second] = after.pendingEvent!.choices;
    const bold = resolveEvent(after, first.id);
    const cautious = resolveEvent(after, second.id);
    expect(bold.stats).not.toEqual(cautious.stats);
    expect(bold.pendingEvent).toBeNull();
    expect(bold.turn).toBe(after.turn + 1);
    expect(bold.journal[0].text).toContain("Bilan");
    expect(isGameState(bold)).toBe(true);
  });
});

describe("validation des sauvegardes", () => {
  it("conserve l'état et la suite du voyage après un aller-retour JSON", () => {
    const first = performActivity(startGame(world, character), "explore");
    const roundTrip: unknown = JSON.parse(JSON.stringify(first));
    expect(isGameState(roundTrip)).toBe(true);
    if (!isGameState(roundTrip)) throw new Error("Sauvegarde invalide");
    expect(survive(roundTrip)).toEqual(survive(first));
  });

  it("rejette les graines vides, les chiffres invalides et les références en dehors de l'archipel", () => {
    const state = startGame(world, character);

    expect(
      isGameState({ ...state, world: { ...state.world, seed: " " } }),
    ).toBe(false);
    expect(
      isGameState({ ...state, world: { ...state.world, climate: "unknown" } }),
    ).toBe(false);
    expect(
      isGameState({ ...state, stats: { ...state.stats, coins: -1 } }),
    ).toBe(false);
    expect(
      isGameState({ ...state, stats: { ...state.stats, health: Infinity } }),
    ).toBe(false);
    expect(isGameState({ ...state, location: "invalid" })).toBe(false);
    expect(isGameState({ ...state, random: -1 })).toBe(false);
    expect(isGameState({ ...state, journal: [] })).toBe(false);
  });

  it("rejette les doublons d'île et les événements falsifiés ou inconnus", () => {
    const state = performActivity(startGame(world, character), "explore");
    expect(
      isGameState({ ...state, islands: Array(5).fill(state.islands[0]) }),
    ).toBe(false);
    expect(
      isGameState({
        ...state,
        pendingEvent: { ...state.pendingEvent, id: "constructor" },
      }),
    ).toBe(false);
    expect(
      isGameState({
        ...state,
        pendingEvent: { ...state.pendingEvent, choices: [] },
      }),
    ).toBe(false);
  });
});
