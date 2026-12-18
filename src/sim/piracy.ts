import { awardCareerPractice } from "./careers";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type { ActionCost, GameState, PiracyState, Stats } from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

export type PirateExpeditionId = "treasure" | "rival";

const treasureBounty = 100_000;
export const pirateNoticeBounty = 250_000;
export const maxPirateBounty = 1_000_000_000;

const expeditionDefinitions = [
  {
    id: "treasure",
    label: "Chercher un trésor",
    description:
      "Explorez une crique oubliée et rapportez au port ce que la mer a laissé derrière elle.",
    result: "Votre équipage rapporte le trésor d’une crique oubliée.",
    hours: 4,
    energy: 21,
    effects: { coins: 22, skill: 2 },
    bounty: treasureBounty,
  },
  {
    id: "rival",
    label: "Défier un équipage rival",
    description:
      "Faites reconnaître votre pavillon lors d’un défi de navigation entre équipages.",
    result:
      "Votre équipage remporte le défi de navigation et son pavillon circule de port en port.",
    hours: 3,
    energy: 25,
    effects: { skill: 4, reputation: 4 },
    bounty: pirateNoticeBounty,
  },
] as const satisfies readonly {
  id: PirateExpeditionId;
  label: string;
  description: string;
  result: string;
  hours: number;
  energy: number;
  effects: Partial<Stats>;
  bounty: number;
}[];

interface PirateMember {
  name: string;
  role: string;
}

const portRecruits: Readonly<Record<string, PirateMember>> = {
  "port-ecume": { name: "Nilo", role: "Vigie" },
  "havre-luciole": { name: "Enora", role: "Navigatrice" },
  "anse-safran": { name: "Basile", role: "Cambusier" },
  "falaises-sel": { name: "Tess", role: "Charpentière" },
  "baie-cendree": { name: "Armand", role: "Mécanicien" },
  "estive-bleue": { name: "Sira", role: "Gabière" },
  "moulins-gris": { name: "Marceau", role: "Intendant" },
  "pinacle-verre": { name: "Lison", role: "Cartographe" },
  "relais-souffle": { name: "Nahla", role: "Voilière" },
  loguetown: { name: "Ivo", role: "Timonnier" },
  "twin-cape": { name: "Noa", role: "Éclaireuse" },
  "whisky-peak": { name: "Azel", role: "Intendante" },
  "little-garden": { name: "Malo", role: "Éclaireur" },
  "drum-island": { name: "Nacre", role: "Soigneuse de bord" },
  nanohana: { name: "Safi", role: "Cambusière" },
  alubarna: { name: "Amin", role: "Cartographe" },
  jaya: { name: "Iska", role: "Vigie" },
  skypiea: { name: "Éole", role: "Navigatrice du ciel" },
  "water-seven": { name: "Tilio", role: "Calfat" },
};

const formatBounty = new Intl.NumberFormat("fr");

export function isPirateCareer(career: string): boolean {
  return career.trim().toLowerCase() === "pirate";
}

export function normalizePirateName(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    /[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(value)
  )
    return null;
  const name = value.trim();
  return name.length >= 2 && name.length <= 32 ? name : null;
}

export function matchesPirateBounty(
  bounty: number,
  expeditions: number,
): boolean {
  if (bounty === maxPirateBounty) {
    return expeditions >= Math.ceil(maxPirateBounty / pirateNoticeBounty);
  }
  if (expeditions > Math.floor(bounty / treasureBounty)) return false;
  const rivalExpeditions =
    (bounty - expeditions * treasureBounty) /
    (pirateNoticeBounty - treasureBounty);
  return Number.isInteger(rivalExpeditions) && rivalExpeditions <= expeditions;
}

export function getPiratePatrolChance(state: GameState): number {
  if (!isPirateCareer(state.character.career)) return 0;
  const bounty = state.piracy?.bounty ?? 0;
  if (bounty >= 1_000_000) return 0.3;
  return bounty >= pirateNoticeBounty ? 0.15 : 0;
}

function activityBlock(state: GameState): string | null {
  if (!isPirateCareer(state.character.career))
    return "Choisissez la carrière Pirate pour mener ces activités.";
  if (state.pendingEvent) return "Terminez la rencontre en cours.";
  if (state.stats.health < 12)
    return "Santé trop faible. Reposez-vous avant de reprendre la mer.";
  return null;
}

function foundingPlan(state: GameState) {
  const cost = { hours: hoursFor(state, 2), coins: 10, energy: 0 };
  const blockReason =
    activityBlock(state) ??
    (state.piracy
      ? "Votre équipage a déjà hissé son pavillon."
      : resourceBlock(state, cost));
  return { cost, blockReason };
}

function recruitAt(id: string): PirateMember | undefined {
  return Object.hasOwn(portRecruits, id) ? portRecruits[id] : undefined;
}

function recruitmentPlan(state: GameState) {
  const pirate = state.piracy;
  const recruit = recruitAt(state.location);
  if (!pirate || !recruit) return null;

  const cost = { hours: hoursFor(state, 2), coins: 8, energy: 0 };
  const blockReason =
    activityBlock(state) ??
    (pirate.recruited.includes(state.location)
      ? "Ce membre a déjà rejoint votre équipage."
      : resourceBlock(state, cost));
  return { ...recruit, cost, blockReason };
}

function expeditionPlan(
  state: GameState,
  definition: (typeof expeditionDefinitions)[number],
) {
  const pirate = state.piracy;
  const cost: ActionCost = {
    hours: hoursFor(state, definition.hours),
    energy: energyFor(state, definition.energy),
    coins: 0,
  };
  const crewBonus = Math.min(3, pirate?.recruited.length ?? 0);
  const gains: Partial<Stats> = definition.effects;
  const effects = {
    ...gains,
    coins: (gains.coins ?? 0) + crewBonus * 4,
    reputation: (gains.reputation ?? 0) + crewBonus,
  };
  const bountyGain = Math.min(
    definition.bounty,
    maxPirateBounty - (pirate?.bounty ?? 0),
  );
  const blockReason =
    activityBlock(state) ??
    (!pirate
      ? "Hissez votre pavillon pour partir en expédition."
      : pirate.lastExpeditionDay === state.day
        ? "Vous avez déjà mené une expédition aujourd’hui."
        : resourceBlock(state, cost));

  return {
    gains: effects,
    view: {
      id: definition.id,
      label: definition.label,
      description: definition.description,
      cost,
      effects: statForecast(
        state.stats,
        statsAfterCost(state.stats, cost, effects),
      ),
      bountyGain,
      blockReason,
    },
  };
}

export function getPiratePanel(state: GameState) {
  if (!isPirateCareer(state.character.career)) return null;
  const pirate = state.piracy;
  const crew = pirate
    ? {
        crewName: pirate.crewName,
        shipName: pirate.shipName,
        bounty: pirate.bounty,
        expeditions: pirate.expeditions,
        members: pirate.recruited.flatMap((id) => {
          const recruit = recruitAt(id);
          return recruit ? [recruit] : [];
        }),
        patrolChance: getPiratePatrolChance(state),
      }
    : null;

  return {
    crew,
    found: foundingPlan(state),
    recruit: recruitmentPlan(state),
    expeditions: expeditionDefinitions.map(
      (definition) => expeditionPlan(state, definition).view,
    ),
  };
}

export function foundPirateCrew(
  state: GameState,
  crewName: string,
  shipName: string,
): GameState {
  const plan = foundingPlan(state);
  const crew = normalizePirateName(crewName);
  const ship = normalizePirateName(shipName);
  if (plan.blockReason || !crew || !ship) return state;

  const piracy: PiracyState = {
    crewName: crew,
    shipName: ship,
    recruited: [],
    bounty: 0,
    expeditions: 0,
  };
  return advanceTurn(
    { ...state, piracy },
    plan.cost,
    {},
    "Pavillon pirate hissé",
    `L’équipage « ${crew} » hisse son pavillon à bord de « ${ship} ».`,
  );
}

export function recruitPirate(state: GameState): GameState {
  const plan = recruitmentPlan(state);
  const piracy = state.piracy;
  if (!plan || plan.blockReason || !piracy) return state;

  return advanceTurn(
    {
      ...state,
      piracy: { ...piracy, recruited: [...piracy.recruited, state.location] },
    },
    plan.cost,
    {},
    "Recrue pirate à bord",
    `${plan.name} rejoint votre équipage. Poste à bord · ${plan.role}.`,
  );
}

export function performPirateExpedition(
  state: GameState,
  id: PirateExpeditionId,
): GameState {
  const definition = expeditionDefinitions.find(
    (expedition) => expedition.id === id,
  );
  const piracy = state.piracy;
  if (!definition || !piracy) return state;

  const { gains, view } = expeditionPlan(state, definition);
  if (view.blockReason) return state;

  const bounty = piracy.bounty + view.bountyGain;
  const bountyNotice = view.bountyGain
    ? ` Votre prime atteint ${formatBounty.format(bounty)} berrys.`
    : "";
  const departure = awardCareerPractice(
    {
      ...state,
      piracy: {
        ...piracy,
        bounty,
        expeditions: piracy.expeditions + 1,
        lastExpeditionDay: state.day,
      },
    },
    "pirate-expedition",
  );
  return advanceTurn(
    departure,
    view.cost,
    gains,
    definition.label,
    definition.result + bountyNotice,
  );
}
