import { energyFor, hoursFor, resourceBlock } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  ActivityId,
  GameState,
  Stats,
} from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

const unlockPoints = 3;
export const maxCareerPractice = 8;
type CareerRank = "Novice" | "Confirmé" | "Maître";
type CareerPractice =
  | ActivityId
  | "first-visit"
  | "market-sale"
  | "contract-delivery"
  | "duel-completed"
  | "pirate-expedition";

export interface CareerProgress {
  name: string;
  points: number;
  rank: CareerRank;
  next: { points: number; rank: CareerRank } | null;
  practice: string;
  specialty: {
    name: string;
    description: string;
    unlocked: boolean;
    cost: ActionCost;
    effects: ActivityForecastEffect[];
  };
}

interface CareerPath {
  actions: readonly CareerPractice[];
  practice: string;
  specialty: {
    name: string;
    description: string;
    cost: ActionCost;
    confirmed: Partial<Stats>;
    master: Partial<Stats>;
  };
}

const paths: Record<string, CareerPath> = {
  Cartographe: {
    actions: ["explore", "first-visit"],
    practice:
      "Explorez une île ou faites escale dans un port pour la première fois.",
    specialty: {
      name: "Relever le littoral",
      description:
        "Vous reportez les écueils sur la carte et partagez vos relevés avec les équipages du port.",
      cost: { hours: 3, energy: 15, coins: 0 },
      confirmed: { skill: 5, reputation: 4 },
      master: { skill: 9, reputation: 7 },
    },
  },
  Marchand: {
    actions: ["work", "market-sale", "contract-delivery"],
    practice:
      "Travaillez au quai, vendez des marchandises ou livrez un contrat de fret.",
    specialty: {
      name: "Négocier un accord",
      description:
        "Vous rapprochez deux équipages et touchez une commission sur leur accord.",
      cost: { hours: 3, energy: 16, coins: 0 },
      confirmed: { coins: 18, reputation: 6 },
      master: { coins: 28, reputation: 10 },
    },
  },
  Mécanicien: {
    actions: ["work"],
    practice: "Travaillez au quai pour pratiquer votre métier.",
    specialty: {
      name: "Remettre un treuil en service",
      description:
        "Vous démontez le treuil du quai et le remettez en service pour les débardeurs.",
      cost: { hours: 4, energy: 18, coins: 0 },
      confirmed: { coins: 13, skill: 5, reputation: 3 },
      master: { coins: 20, skill: 8, reputation: 6 },
    },
  },
  Médecin: {
    actions: ["trade"],
    practice: "Achetez des provisions via l’activité Commercer.",
    specialty: {
      name: "Ouvrir une halte de soins",
      description:
        "Vous achetez du matériel et préparez un poste de soins près du quai.",
      cost: { hours: 3, energy: 12, coins: 4 },
      confirmed: { health: 10, morale: 5, reputation: 5 },
      master: { health: 16, morale: 9, reputation: 8 },
    },
  },
  Duelliste: {
    actions: ["train", "duel-completed"],
    practice: "Entraînez-vous ou terminez un duel au port.",
    specialty: {
      name: "Disputer une passe d’armes",
      description:
        "Vous affrontez un partenaire d’entraînement devant les équipages du port. La passe laisse quelques bleus.",
      cost: { hours: 3, energy: 17, coins: 0 },
      confirmed: { health: -4, skill: 8, reputation: 4 },
      master: { health: -3, skill: 13, reputation: 8 },
    },
  },
  Cuisinier: {
    actions: ["trade", "rest"],
    practice:
      "Achetez des provisions ou reposez-vous quand votre santé, votre énergie ou votre moral ne sont pas au maximum.",
    specialty: {
      name: "Préparer une table commune",
      description:
        "Vous cuisinez des produits du marché et partagez le repas avec les équipages de passage.",
      cost: { hours: 2, energy: 0, coins: 3 },
      confirmed: { energy: 12, morale: 12, reputation: 4 },
      master: { energy: 20, morale: 17, reputation: 7 },
    },
  },
  Pirate: {
    actions: ["explore", "first-visit", "pirate-expedition"],
    practice:
      "Explorez une île, découvrez un port ou menez une expédition sous votre pavillon.",
    specialty: {
      name: "Faire parler le pavillon",
      description:
        "Vous rassemblez l’équipage et racontez vos exploits aux gens du port. Votre pavillon devient plus reconnaissable.",
      cost: { hours: 3, energy: 15, coins: 0 },
      confirmed: { skill: 3, reputation: 6 },
      master: { skill: 5, reputation: 10 },
    },
  },
};

const customPath: CareerPath = {
  actions: ["work"],
  practice: "Travaillez au quai pour développer votre savoir-faire.",
  specialty: {
    name: "Partager son savoir-faire",
    description:
      "Vous aidez les gens du port à mener à bien leur chantier et recevez une part de la paie.",
    cost: { hours: 3, energy: 14, coins: 0 },
    confirmed: { coins: 10, skill: 4, reputation: 3 },
    master: { coins: 16, skill: 7, reputation: 6 },
  },
};

function careerPath(name: string): CareerPath {
  if (name.toLocaleLowerCase("fr") === "pirate") return paths.Pirate;
  return Object.hasOwn(paths, name) ? paths[name] : customPath;
}

export function describeCareerPractice(name: string): string {
  return careerPath(name.trim()).practice;
}

function practiceGain(state: GameState, action: CareerPractice): 0 | 1 {
  const path = careerPath(state.character.career.trim());
  if (
    (state.careerPractice ?? 0) >= maxCareerPractice ||
    !path.actions.includes(action)
  )
    return 0;
  if (action === "rest") {
    const { health, energy, morale } = state.stats;
    if (health === 100 && energy === 100 && morale === 100) return 0;
  }
  return 1;
}

export function getCareerPracticeGain(
  state: GameState,
  activityId: ActivityId,
): 0 | 1 {
  return practiceGain(state, activityId);
}

export function awardCareerPractice(
  state: GameState,
  action: CareerPractice,
): GameState {
  const gain = practiceGain(state, action);
  return gain === 0
    ? state
    : { ...state, careerPractice: (state.careerPractice ?? 0) + gain };
}

function specialtyDetails(state: GameState) {
  const specialty = careerPath(state.character.career.trim()).specialty;
  const cost = {
    hours: hoursFor(state, specialty.cost.hours),
    energy: energyFor(state, specialty.cost.energy),
    coins: specialty.cost.coins,
  };
  const effects =
    (state.careerPractice ?? 0) >= maxCareerPractice
      ? specialty.master
      : specialty.confirmed;
  return { specialty, cost, effects };
}

export function getCareerProgress(state: GameState): CareerProgress {
  const name = state.character.career.trim() || "Navigateur";
  const points = state.careerPractice ?? 0;
  const unlocked = points >= unlockPoints;
  const mastered = points >= maxCareerPractice;
  const { specialty, cost, effects } = specialtyDetails(state);
  const projected = statsAfterCost(state.stats, cost, effects);

  return {
    name,
    points,
    rank: mastered ? "Maître" : unlocked ? "Confirmé" : "Novice",
    next: mastered
      ? null
      : unlocked
        ? { points: maxCareerPractice, rank: "Maître" }
        : { points: unlockPoints, rank: "Confirmé" },
    practice: describeCareerPractice(name),
    specialty: {
      name: specialty.name,
      description: specialty.description,
      unlocked,
      cost,
      effects: statForecast(state.stats, projected),
    },
  };
}

export function getCareerBlockReason(state: GameState): string | null {
  if (state.pendingEvent)
    return "Prenez d’abord une décision sur l’événement en cours.";
  if ((state.careerPractice ?? 0) < unlockPoints)
    return "Atteignez le rang Confirmé pour pratiquer cette spécialité.";
  if (state.stats.health < 12)
    return "Santé trop faible. Reposez-vous avant de pratiquer votre spécialité.";
  const { cost, effects } = specialtyDetails(state);
  const blocked = resourceBlock(state, cost);
  if (blocked) return blocked;
  const updated = statsAfterCost(state.stats, cost, effects);
  return statForecast(state.stats, updated).some(({ max }) => max > 0)
    ? null
    : "Les statistiques gagnées sont déjà au maximum.";
}

export function practiceSpecialty(state: GameState): GameState {
  if (getCareerBlockReason(state)) return state;
  const { specialty, cost, effects } = specialtyDetails(state);
  return advanceTurn(
    state,
    cost,
    effects,
    specialty.name,
    specialty.description,
  );
}
