import { twinCape, waterSeven } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type { ActionCost, FruitId, GameState, HakiLevel } from "./model";
import {
  fruitExploreBonus,
  fruitRestBonus,
  fruitWorkSaving,
} from "./powerEffects";
import { advanceTurn } from "./turn";

export interface FruitDefinition {
  id: FruitId;
  name: string;
  family: "Paramecia" | "Zoan" | "Logia";
  effect: string;
}

export interface PowerAction {
  label: string;
  cost: ActionCost;
  blockReason: string | null;
}

const fruits: readonly FruitDefinition[] = [
  {
    id: "lien",
    name: "Fruit des Nœuds",
    family: "Paramecia",
    effect: `Exploration · +${fruitExploreBonus} en compétence.`,
  },
  {
    id: "pelage",
    name: "Fruit de la Marmotte",
    family: "Zoan",
    effect: `Repos · jusqu’à +${fruitRestBonus} en santé.`,
  },
  {
    id: "brume",
    name: "Fruit de la Brume",
    family: "Logia",
    effect: `Travail · ${fruitWorkSaving} points d’énergie de moins.`,
  },
];

const hakiLessons = {
  1: {
    label: "Éveiller le Haki de l’observation",
    title: "Haki de l’observation éveillé",
    journal:
      "Vous affinez votre perception. En duel, vous feintez avec moins d’effort.",
  },
  2: {
    label: "Apprendre le Haki de l’armement",
    title: "Haki de l’armement appris",
    journal:
      "Vous renforcez votre garde par la volonté. En duel, vous tenez la garde avec moins d’effort.",
  },
} as const;

export function isFruitId(value: unknown): value is FruitId {
  return fruits.some(({ id }) => id === value);
}

function fruitOffer(state: GameState) {
  return (
    state.location === waterSeven.id &&
    state.grandLine?.waterSevenCharted === true &&
    state.visited.includes(waterSeven.id)
  );
}

function fruitAction(state: GameState): PowerAction {
  const cost = { hours: hoursFor(state, 1), coins: 0, energy: 0 };
  let blockReason: string | null = null;
  if (state.powers?.fruit)
    blockReason = "Vous avez déjà mangé un Fruit du Démon.";
  else if (!fruitOffer(state))
    blockReason = "Rejoignez Water Seven pour découvrir les fruits.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  return { label: "Manger le fruit", cost, blockReason };
}

function hakiAction(state: GameState): PowerAction & { canRest: boolean } {
  const haki = state.powers?.haki;
  const label =
    haki?.level === 2
      ? "Entraînement terminé"
      : hakiLessons[haki ? 2 : 1].label;
  const cost = {
    hours: hoursFor(state, 3),
    energy: energyFor(state, 14),
    coins: 0,
  };
  let canRest = false;
  let blockReason: string | null;
  if (haki?.level === 2)
    blockReason = "Vous maîtrisez les deux formes enseignées.";
  else if (!state.grandLine || !state.visited.includes(twinCape.id))
    blockReason =
      "Atteignez Grand Line par Reverse Mountain pour vous entraîner.";
  else if (state.pendingEvent) blockReason = "Terminez la rencontre en cours.";
  else {
    if (haki?.lastTrainingDay === state.day)
      blockReason = "Reprenez l’entraînement un autre jour.";
    else if (state.stats.health < 12)
      blockReason = "Santé trop faible pour cette action. Prenez du repos.";
    else blockReason = resourceBlock(state, cost);
    canRest = blockReason !== null;
  }
  return { label, cost, blockReason, canRest };
}

export function getPowerPanel(state: GameState) {
  const level: 0 | HakiLevel = state.powers?.haki?.level ?? 0;
  return {
    fruit: {
      active: state.powers?.fruit ?? null,
      choices: fruits,
      offer: fruitOffer(state),
      action: fruitAction(state),
    },
    haki: { level, action: hakiAction(state) },
  };
}

export function eatFruit(state: GameState, id: FruitId): GameState {
  const fruit = fruits.find((fruit) => fruit.id === id);
  const { cost, blockReason } = fruitAction(state);
  if (!fruit || blockReason) return state;
  return advanceTurn(
    { ...state, powers: { ...state.powers, fruit: id } },
    cost,
    {},
    "Fruit du Démon consommé",
    `Vous mangez le ${fruit.name}. ${fruit.effect} Vous perdez la faculté de nager.`,
  );
}

export function trainHaki(state: GameState): GameState {
  const { cost, blockReason } = hakiAction(state);
  if (blockReason) return state;
  const level: HakiLevel = state.powers?.haki ? 2 : 1;
  const { title, journal } = hakiLessons[level];
  return advanceTurn(
    {
      ...state,
      powers: { ...state.powers, haki: { level, lastTrainingDay: state.day } },
    },
    cost,
    {},
    title,
    journal,
  );
}
