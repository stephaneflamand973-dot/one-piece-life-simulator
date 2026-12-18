import { awardCareerPractice } from "./careers";
import { energyFor, hoursFor } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  PendingDuel,
  PendingEvent,
  Stats,
} from "./model";
import { hashSeed, randomStep } from "./random";
import { hakiDuelSaving } from "./powerEffects";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

export const duelRounds = 3;

const moves = {
  press: {
    label: "Prendre l’initiative",
    intention: "se prépare à prendre l’initiative.",
    energy: 10,
    beats: "feint",
  },
  guard: {
    label: "Garder la garde",
    intention: "se met en garde.",
    energy: 6,
    beats: "press",
  },
  feint: {
    label: "Tenter une feinte",
    intention: "prépare une feinte.",
    energy: 8,
    beats: "guard",
  },
} as const;

type Move = keyof typeof moves;
type DuelAction = Move | "withdraw";
type RoundResult = "point" | "tie" | "rival" | "withdraw";

const moveIds: readonly Move[] = ["press", "guard", "feint"];
const choices: { id: DuelAction; label: string }[] = [
  ...moveIds.map((id) => ({ id, label: moves[id].label })),
  { id: "withdraw", label: "Se retirer" },
];

export const duelDefinition = {
  id: "training-duel",
  title: "Duel d’entraînement",
  text: "Un défi amical en trois manches, sans perte de santé.",
  choices,
} satisfies Omit<PendingDuel, "round" | "playerScore" | "rivalScore">;

const partners: ReadonlyMap<string, string> = new Map([
  ["port-ecume", "Alix"],
  ["havre-luciole", "Isaline"],
  ["anse-safran", "Saro"],
  ["falaises-sel", "Célian"],
  ["baie-cendree", "Nessa"],
  ["estive-bleue", "Elyan"],
  ["moulins-gris", "Orane"],
  ["pinacle-verre", "Vera"],
  ["relais-souffle", "Armel"],
]);

const outcomes = {
  win: {
    title: "Duel remporté",
    effects: { skill: 5, reputation: 5, morale: 4 },
  },
  draw: { title: "Duel à égalité", effects: { skill: 3, reputation: 2 } },
  loss: { title: "Duel perdu", effects: { skill: 2, morale: -4 } },
  withdraw: { title: "Retrait du duel", effects: { morale: -2 } },
} as const;

interface DuelActionPreview {
  id: DuelAction;
  label: string;
  cost: ActionCost;
  blockReason: string | null;
  result: RoundResult;
  effects: ActivityForecastEffect[];
  hakiSaving: number;
}

function partnerName(state: GameState): string {
  return partners.get(state.location) ?? "Noé";
}

export function isDuelEvent(event: PendingEvent | null): event is PendingDuel {
  return event?.id === duelDefinition.id;
}

function moveCost(state: GameState, action: DuelAction): ActionCost {
  const baseEnergy =
    action === "withdraw" ? 0 : energyFor(state, moves[action].energy);
  const level = state.powers?.haki?.level ?? 0;
  const usesHaki =
    (action === "feint" && level >= 1) || (action === "guard" && level >= 2);
  return {
    hours: hoursFor(state, 1),
    energy: usesHaki ? Math.max(0, baseEnergy - hakiDuelSaving) : baseEnergy,
    coins: 0,
  };
}

function startBlockReason(state: GameState): string | null {
  if (isDuelEvent(state.pendingEvent)) return "Terminez le duel en cours.";
  if (state.pendingEvent) return "Réglez d’abord la rencontre en cours.";
  if (state.lastDuelDay === state.day)
    return "Vous avez déjà pris part à un duel aujourd’hui.";
  if (state.stats.health < 12)
    return "Votre santé est trop basse pour participer.";
  if (moveIds.every((id) => state.stats.energy < moveCost(state, id).energy))
    return "Énergie insuffisante. Reposez-vous avant de vous inscrire.";
  return null;
}

function rivalMove(state: GameState, duel: PendingDuel): Move {
  const seed = hashSeed(
    JSON.stringify([
      state.world.seed,
      state.location,
      state.lastDuelDay,
      duel.round,
    ]),
  );
  return moveIds[Math.floor(randomStep(seed).value * moveIds.length)];
}

function roundResult(action: DuelAction, rival: Move): RoundResult {
  if (action === "withdraw") return "withdraw";
  if (action === rival) return "tie";
  return moves[action].beats === rival ? "point" : "rival";
}

function outcome(playerScore: number, rivalScore: number) {
  if (playerScore === rivalScore) return outcomes.draw;
  return playerScore > rivalScore ? outcomes.win : outcomes.loss;
}

const pointDescriptions: Record<Exclude<RoundResult, "withdraw">, string> = {
  point: "Vous marquez un point.",
  tie: "Aucun point marqué.",
  rival: "Votre partenaire marque un point.",
};

function roundPlan(
  state: GameState,
  duel: PendingDuel,
  choice: { id: DuelAction; label: string },
  rival: Move,
) {
  const { id, label } = choice;
  const cost = moveCost(state, id);
  const result = roundResult(id, rival);
  const playerScore = duel.playerScore + Number(result === "point");
  const rivalScore = duel.rivalScore + Number(result === "rival");
  const finished = duel.round === duelRounds;
  const ending =
    result === "withdraw"
      ? outcomes.withdraw
      : finished
        ? outcome(playerScore, rivalScore)
        : null;
  const effects: Partial<Stats> = ending?.effects ?? {};
  const projected = statsAfterCost(state.stats, cost, effects);

  const preview: DuelActionPreview = {
    id,
    label,
    cost,
    result,
    effects: statForecast(state.stats, projected),
    hakiSaving:
      id === "withdraw" ? 0 : energyFor(state, moves[id].energy) - cost.energy,
    blockReason:
      state.stats.energy < cost.energy
        ? "Énergie insuffisante pour ce choix."
        : null,
  };

  return { preview, effects, ending, playerScore, rivalScore };
}

export function getDuelPreview(state: GameState) {
  const partner = partnerName(state);
  const duel = isDuelEvent(state.pendingEvent) ? state.pendingEvent : null;
  const rival = duel ? rivalMove(state, duel) : null;
  return {
    partner,
    start: {
      cost: moveCost(state, "withdraw"),
      blockReason: startBlockReason(state),
    },
    active:
      duel && rival
        ? {
            round: duel.round,
            playerScore: duel.playerScore,
            rivalScore: duel.rivalScore,
            intention: `${partner} ${moves[rival].intention}`,
            actions: choices.map(
              (choice) => roundPlan(state, duel, choice, rival).preview,
            ),
          }
        : null,
  };
}

export function startDuel(state: GameState): GameState {
  if (startBlockReason(state)) return state;
  const pendingEvent: PendingDuel = {
    ...duelDefinition,
    choices: choices.map((choice) => ({ ...choice })),
    round: 1,
    playerScore: 0,
    rivalScore: 0,
  };
  return advanceTurn(
    { ...state, pendingEvent, lastDuelDay: state.day },
    moveCost(state, "withdraw"),
    {},
    "Duel d’entraînement commencé",
    `Vous retrouvez ${partnerName(state)} au quai pour trois manches amicales.`,
  );
}

export function playDuelRound(state: GameState, action: string): GameState {
  const duel = state.pendingEvent;
  const choice = choices.find(({ id }) => id === action);
  if (!isDuelEvent(duel) || !choice) return state;
  const { preview, effects, ending, playerScore, rivalScore } = roundPlan(
    state,
    duel,
    choice,
    rivalMove(state, duel),
  );
  if (preview.blockReason) return state;

  const pendingEvent = ending
    ? null
    : { ...duel, round: duel.round + 1, playerScore, rivalScore };
  const updated = { ...state, pendingEvent };
  const result =
    preview.result === "withdraw"
      ? "Vous saluez votre partenaire et quittez le duel."
      : `${pointDescriptions[preview.result]} Score ${playerScore} à ${rivalScore}.`;
  const hakiNote =
    preview.hakiSaving > 0
      ? ` Votre Haki économise ${preview.hakiSaving} points d’énergie.`
      : "";
  return advanceTurn(
    ending && preview.result !== "withdraw"
      ? awardCareerPractice(updated, "duel-completed")
      : updated,
    preview.cost,
    effects,
    ending?.title ?? `Duel d’entraînement · Manche ${duel.round}`,
    result + hakiNote,
  );
}
