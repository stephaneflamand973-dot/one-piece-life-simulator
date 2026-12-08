import { describe, expect, it } from "vitest";
import {
  deliverContract,
  describeCareerPractice,
  getCareerBlockReason,
  getCareerPracticeGain,
  getCareerProgress,
  getPortContracts,
  isGameState,
  performActivity,
  practiceSpecialty,
  resolveEvent,
  startGame,
  takeContract,
  tradeMarket,
  travel,
  type ActivityId,
  type GameState,
  type WorldConfig,
} from ".";

const world: WorldConfig = {
  seed: "AUBE-271",
  climate: "temperate",
  difficulty: "balanced",
  pace: "normal",
};

function initial(career = "Cartographe", options: Partial<WorldConfig> = {}) {
  return startGame(
    { ...world, ...options },
    {
      name: "Namiya Vale",
      age: 21,
      pronouns: "elle",
      origin: "Port-Écume",
      career,
      temperament: "Curieuse",
      ambition: "Tracer sa propre route",
      appearance: "Un foulard indigo",
    },
  );
}

function settle(state: GameState) {
  return state.pendingEvent
    ? resolveEvent(state, state.pendingEvent.choices[1].id)
    : state;
}

describe("progression de carrière", () => {
  it("fait progresser la cartographie par l’exploration et les premières escales", () => {
    const start = initial();
    expect(getCareerProgress(start)).toMatchObject({
      name: "Cartographe",
      rank: "Novice",
      points: 0,
      next: { rank: "Confirmé", points: 3 },
      specialty: { name: "Relever le littoral", unlocked: false },
    });
    expect(getCareerBlockReason(start)).toMatch(/Confirmé/);
    expect(practiceSpecialty(start)).toBe(start);
    expect(getCareerPracticeGain(start, "work")).toBe(0);
    expect(getCareerPracticeGain(start, "explore")).toBe(1);

    const destination = start.islands[1].id;
    const arrived = settle(travel(start, destination));
    expect(arrived.careerPractice).toBe(1);
    expect(travel(arrived, start.location).careerPractice).toBe(1);

    const firstExplore = performActivity(arrived, "explore");
    expect(firstExplore.careerPractice).toBe(2);
    expect(performActivity(firstExplore, "explore")).toBe(firstExplore);
    const secondExplore = settle(
      performActivity(settle(firstExplore), "explore"),
    );
    expect(getCareerProgress(secondExplore)).toMatchObject({
      rank: "Confirmé",
      points: 3,
      next: { rank: "Maître", points: 8 },
      specialty: { unlocked: true },
    });
  });

  it("débloque une spécialité prévisible qui avance le temps sans nouveau tirage", () => {
    const state = { ...initial(), careerPractice: 3 };
    expect(getCareerBlockReason(state)).toBeNull();
    expect(getCareerProgress(state).specialty).toMatchObject({
      name: "Relever le littoral",
      cost: { hours: 3, energy: 15, coins: 0 },
      effects: [
        { stat: "energy", min: -15, max: -15 },
        { stat: "skill", min: 5, max: 5 },
        { stat: "reputation", min: 4, max: 4 },
      ],
    });

    const practiced = practiceSpecialty(state);
    expect(practiced.hour).toBe(state.hour + 3);
    expect(practiced.stats.energy).toBe(state.stats.energy - 15);
    expect(practiced.stats.skill).toBe(state.stats.skill + 5);
    expect(practiced.stats.reputation).toBe(state.stats.reputation + 4);
    expect(practiced.journal[0].title).toBe("Relever le littoral");
    expect(practiced.careerPractice).toBe(3);
    expect(practiced.random).toBe(state.random);
    expect(practiced.pendingEvent).toBeNull();
  });

  it("plafonne les points au rang Maître et renforce la spécialité", () => {
    const start = { ...initial(), careerPractice: 7 };
    const mastered = settle(performActivity(start, "explore"));
    expect(getCareerPracticeGain(mastered, "explore")).toBe(0);
    expect(getCareerProgress(mastered)).toMatchObject({
      rank: "Maître",
      points: 8,
      next: null,
      specialty: {
        effects: expect.arrayContaining([
          { stat: "skill", min: 9, max: 9 },
          { stat: "reputation", min: 7, max: 7 },
        ]),
      },
    });
    expect(performActivity(mastered, "explore").careerPractice).toBe(8);
  });

  it("plafonne les effets projetés et respecte les coûts, l’événement et l’état du personnage", () => {
    const start = initial("Cartographe", {
      difficulty: "survival",
      pace: "fast",
    });
    const state = {
      ...start,
      careerPractice: 3,
      stats: { ...start.stats, skill: 98, reputation: 99 },
    };
    expect(getCareerProgress(state).specialty).toMatchObject({
      cost: { hours: 5, energy: 20, coins: 0 },
      effects: [
        { stat: "energy", min: -20, max: -20 },
        { stat: "skill", min: 2, max: 2 },
        { stat: "reputation", min: 1, max: 1 },
      ],
    });
    const practiced = practiceSpecialty(state);
    expect(getCareerBlockReason(practiced)).toMatch(/maximum/);
    expect(practiceSpecialty(practiced)).toBe(practiced);

    const event = performActivity(state, "explore");
    expect(getCareerBlockReason(event)).toMatch(/événement/);
    expect(practiceSpecialty(event)).toBe(event);
    expect(
      getCareerBlockReason({ ...state, stats: { ...state.stats, health: 11 } }),
    ).toMatch(/Santé/);
    expect(
      getCareerBlockReason({ ...state, stats: { ...state.stats, energy: 19 } }),
    ).toMatch(/Énergie/);

    const medic = initial("Médecin");
    expect(
      getCareerBlockReason({
        ...medic,
        careerPractice: 3,
        stats: { ...medic.stats, coins: 3 },
      }),
    ).toMatch(/Pièces/);
  });

  it("relie les pratiques et spécialités aux métiers et garde un choix générique", () => {
    const cases: { career: string; action: ActivityId; specialty: string }[] = [
      { career: "Marchand", action: "work", specialty: "Négocier un accord" },
      {
        career: "Mécanicien",
        action: "work",
        specialty: "Remettre un treuil en service",
      },
      {
        career: "Médecin",
        action: "trade",
        specialty: "Ouvrir une halte de soins",
      },
      {
        career: "Duelliste",
        action: "train",
        specialty: "Disputer une passe d’armes",
      },
      {
        career: "Cuisinier",
        action: "rest",
        specialty: "Préparer une table commune",
      },
      {
        career: "Voilier autodidacte",
        action: "work",
        specialty: "Partager son savoir-faire",
      },
    ];
    for (const { career, action, specialty } of cases) {
      const start = initial(career);
      expect(getCareerPracticeGain(start, action)).toBe(1);
      expect(performActivity(start, action).careerPractice).toBe(1);
      expect(performActivity(start, "explore").careerPractice).toBeUndefined();
      expect(getCareerProgress(start).specialty.name).toBe(specialty);
      expect(describeCareerPractice(` ${career} `)).toBe(
        getCareerProgress(start).practice,
      );
    }
    const cook = initial("Cuisinier");
    const healthy = {
      ...cook,
      stats: { ...cook.stats, health: 100, energy: 100, morale: 100 },
    };
    expect(getCareerPracticeGain(healthy, "rest")).toBe(0);
    expect(performActivity(healthy, "rest").careerPractice).toBeUndefined();
    expect(performActivity(healthy, "trade").careerPractice).toBe(1);
    expect(getCareerProgress(initial("__proto__")).specialty.name).toBe(
      "Partager son savoir-faire",
    );
  });

  it("compte la vente et la livraison du marchand à la réussite uniquement", () => {
    const start = initial("Marchand");
    expect(tradeMarket(start, "sell", "salt", 1)).toBe(start);
    const stock = tradeMarket(start, "buy", "salt", 1);
    expect(stock.careerPractice).toBeUndefined();
    const sold = tradeMarket(stock, "sell", "salt", 1);
    expect(sold.careerPractice).toBe(1);

    const [offer] = getPortContracts(sold);
    const accepted = takeContract(sold, offer.id);
    expect(accepted.careerPractice).toBe(1);
    expect(deliverContract(accepted)).toBe(accepted);
    const arrived = settle(travel(accepted, offer.destinationId));
    const delivered = deliverContract(arrived);
    expect(delivered.careerPractice).toBe(2);
    expect(deliverContract(delivered)).toBe(delivered);
  });

  it("accepte les sauvegardes sans progression et valide les points persistés", () => {
    const start = initial();
    expect(start.careerPractice).toBeUndefined();
    expect(isGameState(start)).toBe(true);
    const state = performActivity(start, "explore");
    expect(isGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
    for (const careerPractice of [0, -1, 0.5, 9, 3.5, Infinity, "3", null]) {
      expect(isGameState({ ...state, careerPractice })).toBe(false);
    }
  });
});
