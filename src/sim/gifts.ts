import { energyFor, hoursFor, resourceBlock } from "./costs";
import type { GameState, GiftId, Stats } from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

export const requiredGiftDiscoveries = 2;
const windDiscount = 8;
const springGains = { health: 12, energy: 10 };
const echoGains = { skill: 5, reputation: 3 };

const gifts = [
  {
    id: "winds",
    label: "Souffle des alizés",
    description: `Économisez ${windDiscount} énergie à votre prochain départ, une fois par jour, quelle que soit la route.`,
  },
  {
    id: "spring",
    label: "Source claire",
    description: `Récupérez jusqu’à ${springGains.health} santé et ${springGains.energy} énergie une fois par jour.`,
  },
  {
    id: "echo",
    label: "Mémoire des pierres",
    description: `Gagnez jusqu’à ${echoGains.skill} savoir-faire et ${echoGains.reputation} réputation une fois par jour en dépensant de l’énergie.`,
  },
] satisfies { id: GiftId; label: string; description: string }[];

interface Invocation {
  label: string;
  text: string;
  hours: number;
  energy: number;
  gains: Partial<Stats>;
}

const invocations: Record<Exclude<GiftId, "winds">, Invocation> = {
  spring: {
    label: "Puiser à la source",
    text: "La fraîcheur de l’eau dissipe la fatigue de votre escale.",
    hours: 1,
    energy: 0,
    gains: springGains,
  },
  echo: {
    label: "Écouter les pierres",
    text: "Les pierres du rivage vous remémorent le savoir-faire des anciens ports.",
    hours: 2,
    energy: 8,
    gains: echoGains,
  },
};

const pendingBlock = "Terminez la rencontre en cours pour utiliser un don.";

export function isGiftId(value: unknown): value is GiftId {
  return gifts.some(({ id }) => id === value);
}

function discoveredEnough(state: GameState): boolean {
  return state.visited.length >= requiredGiftDiscoveries;
}

function giftUsedToday(state: GameState): boolean {
  return state.gift?.usedOnDay === state.day;
}

function attunementCost(state: GameState) {
  return { hours: hoursFor(state, 1), energy: 0, coins: 0 };
}

function attunementBlock(state: GameState): string | null {
  if (!discoveredEnough(state))
    return "Faites escale sur une autre île pour découvrir les dons.";
  if (state.pendingEvent) return pendingBlock;
  if (state.gift?.attunedDay === state.day)
    return "Vous pourrez changer de don le prochain jour de jeu.";
  return null;
}

function invocationPlan(state: GameState) {
  const gift = state.gift;
  if (!gift || gift.id === "winds") return null;
  const { label, text, hours, energy, gains } = invocations[gift.id];
  const cost = {
    hours: hoursFor(state, hours),
    energy: energyFor(state, energy),
    coins: 0,
  };
  const effects = statForecast(
    state.stats,
    statsAfterCost(state.stats, cost, gains),
  );
  let blockReason: string | null;
  if (state.pendingEvent) blockReason = pendingBlock;
  else if (giftUsedToday(state))
    blockReason =
      "Votre don sera de nouveau disponible le prochain jour de jeu.";
  else if (!effects.some(({ max }) => max > 0))
    blockReason = "Les gains de ce don sont déjà au maximum.";
  else blockReason = resourceBlock(state, cost);

  return { gift, text, gains, preview: { label, cost, effects, blockReason } };
}

export function getGiftPanel(state: GameState) {
  return {
    unlocked: discoveredEnough(state),
    discovered: state.visited.length,
    requiredDiscoveries: requiredGiftDiscoveries,
    choices: gifts,
    selected: state.gift?.id ?? null,
    attune: {
      cost: attunementCost(state),
      blockReason: attunementBlock(state),
    },
    invoke: invocationPlan(state)?.preview ?? null,
    readyForTravel: getWindGiftDiscount(state) > 0,
    usedToday: giftUsedToday(state),
  };
}

export function attuneGift(state: GameState, id: GiftId): GameState {
  const gift = gifts.find((gift) => gift.id === id);
  if (!gift || state.gift?.id === id || attunementBlock(state)) return state;

  return advanceTurn(
    { ...state, gift: { ...state.gift, id, attunedDay: state.day } },
    attunementCost(state),
    {},
    state.gift ? "Don changé" : "Don choisi",
    `Vous accordez votre souffle au don « ${gift.label} ».`,
  );
}

export function invokeGift(state: GameState): GameState {
  const plan = invocationPlan(state);
  if (!plan || plan.preview.blockReason) return state;

  return advanceTurn(
    { ...state, gift: { ...plan.gift, usedOnDay: state.day } },
    plan.preview.cost,
    plan.gains,
    plan.preview.label,
    plan.text,
  );
}

export function getWindGiftDiscount(state: GameState): number {
  return state.gift?.id === "winds" && !giftUsedToday(state) ? windDiscount : 0;
}

export function consumeWindGift(state: GameState): GameState {
  if (state.pendingEvent || !state.gift || getWindGiftDiscount(state) === 0)
    return state;
  return { ...state, gift: { ...state.gift, usedOnDay: state.day } };
}
