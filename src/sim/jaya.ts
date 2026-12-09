import { alubarna, jaya, nanohana } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  JayaClue,
  Stats,
} from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

type JayaActionId = "chart" | JayaClue;

interface JayaAction {
  id: JayaActionId;
  label: string;
  description: string;
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
}

interface JayaStatus {
  stage: "none" | "chart" | "sail" | "investigate" | "complete";
  actions: JayaAction[];
  clues: Record<JayaClue, boolean>;
}

const observations: readonly JayaClue[] = ["currents", "witnesses"];

const actions = {
  chart: {
    label: "Relever le cap vers Jaya",
    description:
      "Les équipages de Nanohana vous aident à reporter sur la carte la route de Mock Town.",
    cost: { hours: 2, energy: 8, coins: 0 },
    effects: {},
    journal: "La route maritime entre Nanohana et Jaya figure sur la carte.",
  },
  currents: {
    label: "Observer les courants",
    description:
      "Observez les remous au large et inscrivez leurs heures dans le carnet.",
    cost: { hours: 3, energy: 12, coins: 0 },
    effects: { skill: 2 },
    journal:
      "Un courant profond remonte brusquement au large. Vous notez où et quand la mer se soulève.",
  },
  witnesses: {
    label: "Croiser les témoignages",
    description:
      "À Mock Town, payez une tournée pour comparer les récits des équipages.",
    cost: { hours: 2, energy: 6, coins: 6 },
    effects: { reputation: 2 },
    journal:
      "Plusieurs équipages appellent le phénomène Knock-Up Stream. Leurs récits décrivent une colonne d’eau capable de soulever un navire.",
  },
} as const;

function canChartFrom(state: GameState): boolean {
  return (
    state.location === nanohana.id &&
    state.grandLine?.alabastaRoute !== undefined &&
    state.visited.includes(alubarna.id)
  );
}

function blockReason(state: GameState, id: JayaActionId, cost: ActionCost) {
  if (id === "chart") {
    if (!canChartFrom(state))
      return "Rejoignez Nanohana après avoir visité Alubarna.";
    if (
      state.grandLine?.jayaCharted ||
      state.islands.some(({ id }) => id === jaya.id)
    )
      return "Jaya figure déjà sur la carte.";
  } else {
    if (!state.grandLine?.jayaCharted || state.location !== jaya.id)
      return "Rejoignez Jaya pour poursuivre votre enquête.";
    if (state.grandLine.jayaClues?.[id])
      return "Cet indice figure déjà dans le carnet.";
  }
  if (state.pendingEvent) return "Terminez la rencontre en cours.";
  if (state.stats.health < 12)
    return "Santé trop faible pour cette action. Prenez du repos.";
  return resourceBlock(state, cost);
}

function actionPlan(state: GameState, id: JayaActionId) {
  const action = actions[id];
  const cost = {
    hours: hoursFor(state, action.cost.hours),
    energy: energyFor(state, action.cost.energy),
    coins: action.cost.coins,
  };
  const completesDossier =
    id !== "chart" &&
    Boolean(
      state.grandLine?.jayaClues?.[
        id === "currents" ? "witnesses" : "currents"
      ],
    );
  const changes: Partial<Stats> = { ...action.effects };
  if (completesDossier) changes.morale = 4;
  return {
    action,
    cost,
    changes,
    completesDossier,
    reason: blockReason(state, id, cost),
  };
}

function forecast(state: GameState, id: JayaActionId): JayaAction {
  const { action, cost, changes, reason } = actionPlan(state, id);
  return {
    id,
    label: action.label,
    description: action.description,
    cost,
    effects: statForecast(
      state.stats,
      statsAfterCost(state.stats, cost, changes),
    ),
    blockReason: reason,
  };
}

export function getJayaStatus(state: GameState): JayaStatus {
  const clues = {
    currents: state.grandLine?.jayaClues?.currents === true,
    witnesses: state.grandLine?.jayaClues?.witnesses === true,
  };
  if (canChartFrom(state)) {
    return state.grandLine?.jayaCharted
      ? { stage: "sail", actions: [], clues }
      : { stage: "chart", actions: [forecast(state, "chart")], clues };
  }
  if (state.grandLine?.jayaCharted && state.location === jaya.id) {
    if (clues.currents && clues.witnesses) {
      return { stage: "complete", actions: [], clues };
    }
    return {
      stage: "investigate",
      actions: observations
        .filter((id) => !clues[id])
        .map((id) => forecast(state, id)),
      clues,
    };
  }
  return { stage: "none", actions: [], clues };
}

export function chartJaya(state: GameState): GameState {
  const { action, cost, changes, reason } = actionPlan(state, "chart");
  if (reason || !state.grandLine) return state;
  return advanceTurn(
    {
      ...state,
      islands: [...state.islands, jaya],
      grandLine: { ...state.grandLine, jayaCharted: true },
    },
    cost,
    changes,
    "Route de Jaya relevée",
    action.journal,
  );
}

export function studyJaya(state: GameState, id: JayaClue): GameState {
  const { action, cost, changes, completesDossier, reason } = actionPlan(
    state,
    id,
  );
  if (reason || !state.grandLine) return state;
  const journal = completesDossier
    ? `${action.journal} Les observations et les récits concordent. Votre dossier sur le Knock-Up Stream est complet.`
    : action.journal;
  return advanceTurn(
    {
      ...state,
      grandLine: {
        ...state.grandLine,
        jayaClues: { ...state.grandLine.jayaClues, [id]: true },
      },
    },
    cost,
    changes,
    completesDossier ? "Dossier du Knock-Up Stream terminé" : action.label,
    journal,
  );
}
